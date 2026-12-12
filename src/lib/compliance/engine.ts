// Reconciliation engine. One pass, one direction:
//   CoS records + payroll + rota + absence  →  rule resolution  →  checks
//   →  findings (expected / actual / rule / source records)  →  reporting clocks
//   →  Health Score
// Every screen reads from this output, so the figures agree everywhere.
// Checks are deterministic: the same records always give the same findings.

import {
  addDays,
  addWorkingDays,
  daysBetween,
  formatDate,
  formatMonth,
  monthEnd,
  monthStart,
  workingDaysBetween,
  workingDaysIn,
} from "./calendar";
import { resolveDuty, resolveThreshold, RULES, type ThresholdResolution } from "./rules";
import type { Absence, Employer, PayRecord, RotaRecord, Worker } from "./sample-data";

export type Severity = "critical" | "high" | "medium" | "review" | "task";
export type Check = "salary" | "hours" | "location" | "absence" | "start" | "permission";

export const CHECK_LABEL: Record<Check, string> = {
  salary: "Salary",
  hours: "Hours",
  location: "Work location",
  absence: "Absence",
  start: "Start date",
  permission: "Permission end",
};

export type FindingCode =
  | "PAY_BELOW_THRESHOLD"
  | "HOURLY_BELOW_MINIMUM"
  | "PAY_BELOW_COS"
  | "NO_RULE_RESOLVED"
  | "HOURS_SHORTFALL"
  | "HOURS_VARIANCE_REVIEW"
  | "WORK_LOCATION_CHANGE"
  | "UNAUTHORISED_ABSENCE"
  | "UNPAID_LEAVE_OVER_4_WEEKS"
  | "START_NOT_RECORDED"
  | "RECHECK_DUE";

export const CODE_INFO: Record<
  FindingCode,
  { title: string; check: Check; severity: Severity; reportable: boolean }
> = {
  PAY_BELOW_THRESHOLD: {
    title: "Pay below salary threshold",
    check: "salary",
    severity: "critical",
    reportable: true,
  },
  HOURLY_BELOW_MINIMUM: {
    title: "Hourly rate below minimum",
    check: "salary",
    severity: "critical",
    reportable: true,
  },
  PAY_BELOW_COS: {
    title: "Pay below CoS salary",
    check: "salary",
    severity: "high",
    reportable: true,
  },
  NO_RULE_RESOLVED: {
    title: "No salary rule for this CoS date",
    check: "salary",
    severity: "review",
    reportable: false,
  },
  HOURS_SHORTFALL: {
    title: "Rota hours below CoS hours",
    check: "hours",
    severity: "medium",
    reportable: true,
  },
  HOURS_VARIANCE_REVIEW: {
    title: "Rota hours short: confirm with manager",
    check: "hours",
    severity: "review",
    reportable: false,
  },
  WORK_LOCATION_CHANGE: {
    title: "Work location not on the CoS",
    check: "location",
    severity: "high",
    reportable: true,
  },
  UNAUTHORISED_ABSENCE: {
    title: "Unauthorised absence over 10 working days",
    check: "absence",
    severity: "high",
    reportable: true,
  },
  UNPAID_LEAVE_OVER_4_WEEKS: {
    title: "Unpaid leave over 4 weeks this year",
    check: "absence",
    severity: "high",
    reportable: true,
  },
  START_NOT_RECORDED: {
    title: "No start within 28 days",
    check: "start",
    severity: "high",
    reportable: true,
  },
  RECHECK_DUE: {
    title: "Right-to-work recheck due",
    check: "permission",
    severity: "task",
    reportable: false,
  },
};

export type Finding = {
  id: string;
  code: FindingCode;
  title: string;
  check: Check;
  severity: Severity;
  reportable: boolean;
  workerId: string;
  workerName: string;
  period: string | null;
  eventDate: string;
  expected: string;
  actual: string;
  ruleIds: string[];
  sourceRecords: string[];
  deadline: string | null;
};

export type PeriodRow = {
  workerId: string;
  month: string;
  basicPay: number;
  paidHours: number;
  rotaHours: number;
  cosMonthly: number;
  thresholdMonthly: number | null;
  findingCodes: FindingCode[];
};

export type WorkerResult = Worker & { threshold: ThresholdResolution };

export type EngineInput = {
  employer: Employer;
  workers: Worker[];
  payroll: PayRecord[];
  rota: RotaRecord[];
  absences: Absence[];
  asOf: string;
  knownAt?: string;
};

export type EngineResult = {
  employer: Employer;
  asOf: string;
  knownAt: string;
  workers: WorkerResult[];
  periods: PeriodRow[];
  findings: Finding[];
  stats: {
    workers: number;
    periodsChecked: number;
    shifts: number;
    findings: number;
    reportable: number;
  };
};

const gbp = (n: number) =>
  `£${n.toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

export function runEngine(input: EngineInput): EngineResult {
  const { employer, workers, payroll, rota, absences, asOf } = input;
  const knownAt = input.knownAt ?? asOf;
  const reportDays =
    (resolveDuty("reporting_window", asOf, knownAt)?.value.workingDays as number) ?? 10;
  const tol = resolveDuty("hours_tolerance", asOf, knownAt)?.value ?? { review: 0.1, finding: 0.2 };
  const findings: Finding[] = [];
  const periods: PeriodRow[] = [];

  const add = (
    w: Worker,
    code: FindingCode,
    f: Omit<
      Finding,
      "id" | "code" | "title" | "check" | "severity" | "reportable" | "workerId" | "workerName"
    >,
  ) => {
    const info = CODE_INFO[code];
    findings.push({
      id: `${code}|${w.id}|${f.eventDate}`,
      code,
      title: info.title,
      check: info.check,
      severity: info.severity,
      reportable: info.reportable,
      workerId: w.id,
      workerName: w.name,
      ...f,
    });
  };

  const workerResults: WorkerResult[] = workers.map((w) => ({
    ...w,
    threshold: resolveThreshold(
      { route: w.route, assigned: w.cos.assigned, firstCos: w.cos.firstCos },
      knownAt,
    ),
  }));

  for (const w of workerResults) {
    const th = w.threshold;
    if (!th.rule) {
      add(w, "NO_RULE_RESOLVED", {
        period: null,
        eventDate: w.cos.assigned,
        expected: "a salary threshold record for this CoS date",
        actual:
          th.reason +
          " Salary threshold not checked; confirm the applicable rule with the adviser.",
        ruleIds: [],
        sourceRecords: [w.cos.id],
        deadline: null,
      });
    }

    const wAbs = absences.filter((a) => a.workerId === w.id);
    const absentIn = (month: string) => {
      const from = monthStart(month),
        to = monthEnd(month);
      return wAbs.reduce((n, a) => {
        const s = a.from > from ? a.from : from,
          e = a.to < to ? a.to : to;
        return s <= e ? n + workingDaysIn(s, e).length : n;
      }, 0);
    };

    let prevShort = 0;
    const wPay = payroll
      .filter((p) => p.workerId === w.id)
      .sort((a, b) => a.month.localeCompare(b.month));
    for (const p of wPay) {
      const end = monthEnd(p.month);
      const r = rota.find((x) => x.workerId === w.id && x.month === p.month);
      const wd = workingDaysIn(monthStart(p.month), end).length;
      const share = 1 - absentIn(p.month) / wd; // pay and hours expectations net of recorded absence
      const codes: FindingCode[] = [];
      const deadline = addWorkingDays(end, reportDays);
      const src = [p.id, ...(r ? [r.id] : [])];
      const cosMonthly = w.cos.salary / 12;

      if (share > 0) {
        // Salary threshold (resolved from the CoS assignment date)
        if (th.rule) {
          const annualised = (p.basicPay / share) * 12;
          if (annualised < th.annual - 0.5) {
            codes.push("PAY_BELOW_THRESHOLD");
            add(w, "PAY_BELOW_THRESHOLD", {
              period: p.month,
              eventDate: end,
              expected: `annualised basic pay at least ${gbp(th.annual)}`,
              actual: `${gbp(Math.round(annualised))} (${gbp(p.basicPay)} basic in ${formatMonth(p.month)})`,
              ruleIds: [th.rule.id, "RPT-10WD"],
              sourceRecords: [p.id],
              deadline,
            });
          }
          if (th.hourly && p.paidHours > 0 && p.basicPay / p.paidHours < th.hourly - 0.005) {
            codes.push("HOURLY_BELOW_MINIMUM");
            add(w, "HOURLY_BELOW_MINIMUM", {
              period: p.month,
              eventDate: end,
              expected: `at least ${gbp(th.hourly)} an hour`,
              actual: `${gbp(Math.round((p.basicPay / p.paidHours) * 100) / 100)} an hour (${gbp(p.basicPay)} for ${p.paidHours} hours)`,
              ruleIds: [th.rule.id, "RPT-10WD"],
              sourceRecords: [p.id],
              deadline,
            });
          }
        }
        // CoS salary each pay period (duty resolved from the period date)
        const payCos = resolveDuty("pay_at_least_cos_salary", end, knownAt);
        const expectedCos = cosMonthly * share;
        if (payCos && p.basicPay < expectedCos - 0.01) {
          codes.push("PAY_BELOW_COS");
          add(w, "PAY_BELOW_COS", {
            period: p.month,
            eventDate: end,
            expected: `basic pay at least ${gbp(Math.round(expectedCos * 100) / 100)} (CoS salary ${gbp(w.cos.salary)} pro rata)`,
            actual: `${gbp(p.basicPay)} in ${formatMonth(p.month)}`,
            ruleIds: [payCos.id, "RPT-10WD"],
            sourceRecords: [p.id],
            deadline,
          });
        }
      }

      // Hours: rota against CoS weekly hours, net of recorded absence
      const expectedHours = ((w.cos.weeklyHours * 52) / 12) * share;
      const rotaHours = r?.hours ?? 0;
      const short = expectedHours > 0 ? (expectedHours - rotaHours) / expectedHours : 0;
      const tolReview = tol.review as number,
        tolFinding = tol.finding as number;
      if (short >= tolFinding || (short > tolReview && prevShort > tolReview)) {
        codes.push("HOURS_SHORTFALL");
        add(w, "HOURS_SHORTFALL", {
          period: p.month,
          eventDate: end,
          expected: `about ${Math.round(expectedHours)} hours (${w.cos.weeklyHours} a week, net of absence)`,
          actual: `${rotaHours} hours on the rota (${Math.round(short * 100)}% short)`,
          ruleIds: ["HRS-TOL", "RPT-10WD"],
          sourceRecords: src,
          deadline,
        });
      } else if (short > tolReview) {
        codes.push("HOURS_VARIANCE_REVIEW");
        add(w, "HOURS_VARIANCE_REVIEW", {
          period: p.month,
          eventDate: end,
          expected: `about ${Math.round(expectedHours)} hours`,
          actual: `${rotaHours} hours (${Math.round(short * 100)}% short); confirm with the manager`,
          ruleIds: ["HRS-TOL"],
          sourceRecords: src,
          deadline: null,
        });
      }
      prevShort = short;

      // Work location: every rostered site must be on the CoS
      for (const s of r?.sites ?? []) {
        if (!w.cos.sites.includes(s.site)) {
          codes.push("WORK_LOCATION_CHANGE");
          add(w, "WORK_LOCATION_CHANGE", {
            period: p.month,
            eventDate: s.firstDate,
            expected: `work at ${w.cos.sites.join(", ")}`,
            actual: `rostered at ${s.site} from ${formatDate(s.firstDate)}`,
            ruleIds: ["RPT-10WD"],
            sourceRecords: [r!.id, w.cos.id],
            deadline: addWorkingDays(s.firstDate, reportDays),
          });
        }
      }

      periods.push({
        workerId: w.id,
        month: p.month,
        basicPay: p.basicPay,
        paidHours: p.paidHours,
        rotaHours,
        cosMonthly: Math.round(cosMonthly * 100) / 100,
        thresholdMonthly: th.rule ? Math.round((th.annual / 12) * 100) / 100 : null,
        findingCodes: codes,
      });
    }

    // Unauthorised absence over 10 consecutive working days
    const absLimit =
      (resolveDuty("unauthorised_absence_limit", asOf, knownAt)?.value
        .consecutiveWorkingDays as number) ?? 10;
    for (const a of wAbs.filter((x) => x.type === "unauthorised")) {
      const days = workingDaysIn(a.from, a.to);
      if (days.length > absLimit) {
        const trigger = days[absLimit];
        add(w, "UNAUTHORISED_ABSENCE", {
          period: trigger.slice(0, 7),
          eventDate: trigger,
          expected: `no more than ${absLimit} consecutive working days without permission`,
          actual: `absent ${formatDate(a.from)} to ${formatDate(a.to)} (${days.length} working days)`,
          ruleIds: ["ABS-10WD", "RPT-10WD"],
          sourceRecords: [a.id],
          deadline: addWorkingDays(trigger, reportDays),
        });
      }
    }

    // Unpaid leave over 4 weeks in a calendar year
    const unpaidLimit =
      (resolveDuty("unpaid_absence_limit", asOf, knownAt)?.value.workingDaysPerYear as number) ??
      20;
    const byYear = new Map<string, { days: string[]; ids: string[] }>();
    for (const a of wAbs.filter((x) => x.type === "unpaid")) {
      for (const d of workingDaysIn(a.from, a.to)) {
        const y = d.slice(0, 4);
        const e = byYear.get(y) ?? { days: [], ids: [] };
        e.days.push(d);
        if (!e.ids.includes(a.id)) e.ids.push(a.id);
        byYear.set(y, e);
      }
    }
    for (const [y, e] of byYear) {
      if (e.days.length > unpaidLimit) {
        const trigger = e.days.sort()[unpaidLimit];
        add(w, "UNPAID_LEAVE_OVER_4_WEEKS", {
          period: trigger.slice(0, 7),
          eventDate: trigger,
          expected: `no more than 4 weeks (${unpaidLimit} working days) unpaid in ${y}`,
          actual: `${e.days.length} working days unpaid in ${y}`,
          ruleIds: ["ABS-4WK", "RPT-10WD"],
          sourceRecords: e.ids,
          deadline: addWorkingDays(trigger, reportDays),
        });
      }
    }

    // Start: a pay or rota record within 28 days of the expected start
    const startDays = (resolveDuty("start_window", asOf, knownAt)?.value.days as number) ?? 28;
    const startBy = addDays(w.cos.start, startDays);
    const started =
      wPay.some((p) => p.basicPay > 0) || rota.some((x) => x.workerId === w.id && x.hours > 0);
    if (!started && startBy <= asOf) {
      add(w, "START_NOT_RECORDED", {
        period: null,
        eventDate: startBy,
        expected: `first pay or rota record by ${formatDate(startBy)} (start ${formatDate(w.cos.start)})`,
        actual: "no pay or rota record since the expected start",
        ruleIds: ["START-28D", "RPT-10WD"],
        sourceRecords: [w.cos.id],
        deadline: addWorkingDays(startBy, reportDays),
      });
    }

    // Permission end: recheck reminders
    const stages = (resolveDuty("permission_alerts", asOf, knownAt)?.value
      .daysBefore as number[]) ?? [90, 60, 30, 14];
    const left = daysBetween(asOf, w.permissionEnd);
    const stage = [...stages].sort((a, b) => a - b).find((s) => left <= s);
    if (stage !== undefined && left >= 0) {
      add(w, "RECHECK_DUE", {
        period: null,
        eventDate: addDays(w.permissionEnd, -stage),
        expected: `right-to-work recheck before ${formatDate(w.permissionEnd)}`,
        actual: `${left} days left (${stage}-day reminder)`,
        ruleIds: ["EXP-ALERTS"],
        sourceRecords: [w.cos.id],
        deadline: w.permissionEnd,
      });
    }
  }

  findings.sort(
    (a, b) =>
      (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999") ||
      a.workerName.localeCompare(b.workerName),
  );

  return {
    employer,
    asOf,
    knownAt,
    workers: workerResults,
    periods,
    findings,
    stats: {
      workers: workers.length,
      periodsChecked: periods.length,
      shifts: rota.reduce((n, r) => n + r.shifts, 0),
      findings: findings.length,
      reportable: findings.filter((f) => f.reportable).length,
    },
  };
}

// ---------------------------------------------------------------------------
// Actions, clocks and the Health Score
// ---------------------------------------------------------------------------

export type ActionStatus = "open" | "reported" | "done";
export type ActionRecord = { findingId: string; status: ActionStatus; at: string; by: string };

export const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 1,
  high: 2,
  medium: 3,
  review: 4,
  task: 5,
};

export function statusOf(f: Finding, actions: Record<string, ActionRecord>): ActionStatus {
  return actions[f.id]?.status ?? "open";
}

export function isOpen(f: Finding, actions: Record<string, ActionRecord>): boolean {
  return statusOf(f, actions) === "open";
}

export type Clock = { left: number; overdue: boolean; used: number };

/** The 10-working-day reporting clock for a reportable finding. */
export function clockFor(f: Finding, asOf: string): Clock | null {
  if (!f.reportable || !f.deadline) return null;
  const left = workingDaysBetween(asOf, f.deadline);
  return { left, overdue: left < 0, used: Math.max(0, Math.min(10, 10 - left)) };
}

export type HealthComponent = {
  key: string;
  label: string;
  weight: number;
  value: number;
  detail: string;
};
export type Health = {
  score: number;
  band: "green" | "amber" | "red";
  components: HealthComponent[];
};

const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 10,
  high: 4,
  medium: 2,
  review: 1,
  task: 0,
};

/** Sponsor Licence Health Score: five published components (plan, page 10). */
export function computeHealth(r: EngineResult, actions: Record<string, ActionRecord>): Health {
  const breaches = r.findings.filter(
    (f) => f.period && ["critical", "high", "medium"].includes(f.severity),
  );
  const badPeriods = new Set(breaches.map((f) => `${f.workerId}|${f.period}`));
  const clean = r.stats.periodsChecked ? 1 - badPeriods.size / r.stats.periodsChecked : 1;

  const due = r.findings.filter((f) => f.reportable && f.deadline && f.deadline <= r.asOf);
  const onTime = due.filter((f) => {
    const a = actions[f.id];
    return a && a.status !== "open" && a.at.slice(0, 10) <= f.deadline!;
  });
  const timeliness = due.length ? onTime.length / due.length : 1;

  const weighted = r.findings
    .filter((f) => isOpen(f, actions))
    .reduce((n, f) => n + SEVERITY_WEIGHT[f.severity], 0);
  const openScore = Math.max(0, 1 - weighted / (r.stats.workers * 4));

  const urgent = r.findings.filter(
    (f) => f.code === "RECHECK_DUE" && isOpen(f, actions) && daysBetween(r.asOf, f.deadline!) <= 14,
  );
  const rechecks = r.stats.workers ? 1 - urgent.length / r.stats.workers : 1;

  const complete = r.workers.filter(
    (w) =>
      w.cos.soc &&
      w.cos.salary &&
      w.cos.weeklyHours &&
      w.cos.sites.length &&
      w.cos.start &&
      w.permissionEnd,
  );
  const records = r.stats.workers ? complete.length / r.stats.workers : 1;

  const pct = (x: number) => Math.round(x * 1000) / 10;
  const components: HealthComponent[] = [
    {
      key: "clean",
      label: "Clean pay periods",
      weight: 40,
      value: pct(clean),
      detail: `${r.stats.periodsChecked - badPeriods.size} of ${r.stats.periodsChecked} pay periods without a breach`,
    },
    {
      key: "timeliness",
      label: "Reports on time",
      weight: 20,
      value: pct(timeliness),
      detail: `${onTime.length} of ${due.length} reports due so far made by the deadline`,
    },
    {
      key: "open",
      label: "Open findings",
      weight: 20,
      value: pct(openScore),
      detail: `severity-weighted open findings: ${weighted} (critical 10, high 4, medium 2, review 1)`,
    },
    {
      key: "rechecks",
      label: "Right-to-work rechecks",
      weight: 10,
      value: pct(rechecks),
      detail: `${urgent.length} recheck${urgent.length === 1 ? "" : "s"} due within 14 days and not done`,
    },
    {
      key: "records",
      label: "Records complete",
      weight: 10,
      value: pct(records),
      detail: `${complete.length} of ${r.stats.workers} CoS records complete`,
    },
  ];
  const score =
    Math.round(components.reduce((n, c) => n + (c.value * c.weight) / 100, 0) * 10) / 10;
  return { score, band: score >= 80 ? "green" : score >= 60 ? "amber" : "red", components };
}

// ---------------------------------------------------------------------------
// Audit trail, derived from the engine run and the actions taken
// ---------------------------------------------------------------------------

export type AuditEntry = {
  at: string;
  who: string;
  kind: "RULE" | "RECON" | "CLOCK" | "ACTION" | "RECORD";
  text: string;
  workerId?: string;
};

export function buildAudit(r: EngineResult, actions: Record<string, ActionRecord>): AuditEntry[] {
  const out: AuditEntry[] = [];
  const unresolved = r.workers.filter((w) => !w.threshold.rule).length;
  out.push({
    at: `${r.asOf}T06:00`,
    who: "System",
    kind: "RULE",
    text: `Rule library v1.0 loaded: ${RULES.length} records, all draft pending adviser sign-off`,
  });
  out.push({
    at: `${r.asOf}T06:01`,
    who: "System",
    kind: "RULE",
    text: `Thresholds resolved for ${r.workers.length - unresolved} of ${r.workers.length} workers${unresolved ? `; ${unresolved} with no rule for the CoS date` : ""}`,
  });
  out.push({
    at: `${r.asOf}T06:02`,
    who: "System",
    kind: "RECON",
    text: `Reconciliation run: ${r.stats.periodsChecked} pay periods, ${r.stats.shifts.toLocaleString()} shifts, ${r.stats.findings} findings`,
  });
  for (const f of r.findings.filter((x) => x.reportable)) {
    out.push({
      at: `${f.eventDate}T09:00`,
      who: "System",
      kind: "CLOCK",
      workerId: f.workerId,
      text: `Clock opened: ${f.title}, ${f.workerName}. Report by ${formatDate(f.deadline!)}`,
    });
  }
  for (const a of Object.values(actions)) {
    const f = r.findings.find((x) => x.id === a.findingId);
    if (!f || a.status === "open") continue;
    out.push({
      at: a.at.length === 10 ? `${a.at}T12:00` : a.at,
      who: a.by,
      kind: "ACTION",
      workerId: f.workerId,
      text: `${a.status === "reported" ? "Reported to the Home Office" : "Marked done"}: ${f.title}, ${f.workerName}`,
    });
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
