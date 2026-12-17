// Versioned rule library. Values mirror rule library v1.0 in the founders'
// prototype (complibridge-ai-prototype.vercel.app/api/rules). Every record is a
// DRAFT until the IAA-registered adviser signs it off (plan, page 9).
//
// Two time dimensions (bitemporal):
//   from / to          the dates the rule applies in law
//   recorded / superseded  when the platform learned it / replaced the record
// A threshold is resolved from the date the CoS was assigned; a duty such as
// PAY-COS-2026 is resolved from the pay period it is tested against.

export type Route = "skilled_worker" | "health_and_care";

export type RuleKind =
  | "general_threshold"
  | "pay_at_least_cos_salary"
  | "reporting_window"
  | "unauthorised_absence_limit"
  | "unpaid_absence_limit"
  | "start_window"
  | "hours_tolerance"
  | "permission_alerts";

export type RuleRecord = {
  id: string;
  kind: RuleKind;
  conditions: { route?: Route; firstCosBefore?: string; firstCosOnOrAfter?: string };
  value: Record<string, number | number[] | null>;
  from: string;
  to: string | null;
  recorded: string;
  superseded: string | null;
  status: "draft" | "signed";
  source: string;
};

export const RULE_LIBRARY_VERSION = "1.0";

export const RULES: RuleRecord[] = [
  {
    id: "GEN-THR-2024",
    kind: "general_threshold",
    conditions: { route: "skilled_worker", firstCosOnOrAfter: "2024-04-04" },
    value: { annual: 38700, hourly: 15.88 },
    from: "2024-04-04",
    to: "2025-07-21",
    recorded: "2025-07-15",
    superseded: null,
    status: "draft",
    source: "Immigration Rules Appendix Skilled Worker as amended 4 April 2024",
  },
  {
    id: "GEN-THR-2025",
    kind: "general_threshold",
    conditions: { route: "skilled_worker", firstCosOnOrAfter: "2024-04-04" },
    value: { annual: 41700, hourly: 17.13 },
    from: "2025-07-22",
    to: null,
    recorded: "2025-07-15",
    superseded: null,
    status: "draft",
    source: "Statement of Changes HC 997, in force 22 July 2025",
  },
  {
    id: "TRN-THR-2024",
    kind: "general_threshold",
    conditions: { route: "skilled_worker", firstCosBefore: "2024-04-04" },
    value: { annual: 29000, hourly: null },
    from: "2024-04-04",
    to: "2025-07-21",
    recorded: "2025-07-15",
    superseded: null,
    status: "draft",
    source: "Transitional threshold for workers first sponsored before 4 April 2024",
  },
  {
    id: "TRN-THR-2025",
    kind: "general_threshold",
    conditions: { route: "skilled_worker", firstCosBefore: "2024-04-04" },
    value: { annual: 31300, hourly: null },
    from: "2025-07-22",
    to: null,
    recorded: "2025-07-15",
    superseded: null,
    status: "draft",
    source: "Statement of Changes HC 997, transitional threshold from 22 July 2025",
  },
  {
    id: "HCW-THR-2024",
    kind: "general_threshold",
    conditions: { route: "health_and_care" },
    value: { annual: 25000, hourly: 12.21 },
    from: "2024-04-04",
    to: null,
    recorded: "2025-04-01",
    superseded: null,
    status: "draft",
    source:
      "Health and Care Worker minimum for care roles (SOC 6135/6136); hourly floor at the National Living Wage",
  },
  {
    id: "PAY-COS-2026",
    kind: "pay_at_least_cos_salary",
    conditions: {},
    value: { required: 1 },
    from: "2026-04-01",
    to: null,
    recorded: "2026-03-20",
    superseded: null,
    status: "draft",
    source:
      "Sponsor guidance Part 3, spring 2026: salary on the CoS to be paid in every pay period",
  },
  {
    id: "RPT-10WD",
    kind: "reporting_window",
    conditions: {},
    value: { workingDays: 10 },
    from: "2024-04-04",
    to: null,
    recorded: "2025-01-10",
    superseded: null,
    status: "draft",
    source: "Sponsor guidance Part 3: report changes within 10 working days",
  },
  {
    id: "ABS-10WD",
    kind: "unauthorised_absence_limit",
    conditions: {},
    value: { consecutiveWorkingDays: 10 },
    from: "2024-04-04",
    to: null,
    recorded: "2025-01-10",
    superseded: null,
    status: "draft",
    source:
      "Sponsor guidance Part 3: report absence of more than 10 consecutive working days without permission",
  },
  {
    id: "ABS-4WK",
    kind: "unpaid_absence_limit",
    conditions: {},
    value: { workingDaysPerYear: 20 },
    from: "2024-04-04",
    to: null,
    recorded: "2025-01-10",
    superseded: null,
    status: "draft",
    source:
      "Sponsor guidance Part 3: unpaid or reduced-pay leave over 4 weeks in a calendar year (statutory leave excluded)",
  },
  {
    id: "START-28D",
    kind: "start_window",
    conditions: {},
    value: { days: 28 },
    from: "2024-04-04",
    to: null,
    recorded: "2025-01-10",
    superseded: null,
    status: "draft",
    source:
      "Sponsor guidance Part 3: report a worker who does not start within 28 days of the expected start",
  },
  {
    id: "HRS-TOL",
    kind: "hours_tolerance",
    conditions: {},
    value: { review: 0.1, finding: 0.2 },
    from: "2024-04-04",
    to: null,
    recorded: "2025-01-10",
    superseded: null,
    status: "draft",
    source:
      "Product setting: a shortfall of 20% or more, or above 10% in two consecutive periods, is a finding; a single period between 10% and 20% is a review item",
  },
  {
    id: "EXP-ALERTS",
    kind: "permission_alerts",
    conditions: {},
    value: { daysBefore: [90, 60, 30, 14] },
    from: "2024-04-04",
    to: null,
    recorded: "2025-01-10",
    superseded: null,
    status: "draft",
    source: "Product setting: recheck reminders before permission end",
  },
];

/** Was this record part of the library on `knownAt`? */
function knownOn(r: RuleRecord, knownAt: string): boolean {
  return r.recorded <= knownAt && (r.superseded === null || r.superseded > knownAt);
}

function inForce(r: RuleRecord, on: string): boolean {
  return r.from <= on && (r.to === null || on <= r.to);
}

export type ThresholdResolution =
  | { rule: RuleRecord; annual: number; hourly: number | null; reason: string }
  | { rule: null; reason: string };

/** Salary threshold for a CoS, from its assignment date and the worker's first CoS date. */
export function resolveThreshold(
  cos: { route: Route; assigned: string; firstCos: string },
  knownAt: string,
): ThresholdResolution {
  const match = RULES.find(
    (r) =>
      r.kind === "general_threshold" &&
      knownOn(r, knownAt) &&
      inForce(r, cos.assigned) &&
      (!r.conditions.route || r.conditions.route === cos.route) &&
      (!r.conditions.firstCosBefore || cos.firstCos < r.conditions.firstCosBefore) &&
      (!r.conditions.firstCosOnOrAfter || cos.firstCos >= r.conditions.firstCosOnOrAfter),
  );
  if (!match) {
    return {
      rule: null,
      reason: `No threshold record in library v${RULE_LIBRARY_VERSION} covers a CoS assigned on ${cos.assigned}.`,
    };
  }
  return {
    rule: match,
    annual: match.value.annual as number,
    hourly: (match.value.hourly as number | null) ?? null,
    reason: `CoS assigned ${cos.assigned}${
      match.conditions.firstCosBefore
        ? `, first sponsored before ${match.conditions.firstCosBefore} (transitional)`
        : ""
    }.`,
  };
}

/** A duty rule in force for a given date (e.g. a pay period end). */
export function resolveDuty(kind: RuleKind, on: string, knownAt: string): RuleRecord | null {
  return RULES.find((r) => r.kind === kind && knownOn(r, knownAt) && inForce(r, on)) ?? null;
}

export function ruleById(id: string): RuleRecord | undefined {
  return RULES.find((r) => r.id === id);
}
