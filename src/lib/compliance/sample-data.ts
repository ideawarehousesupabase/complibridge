// Illustrative sample employer. Every name, site and figure here is made up.
// Payroll and rota records are GENERATED from each worker's CoS terms, so the
// clean months are consistent by construction. The planted issues below are
// the only departures, and the engine has to find them from the records alone.
//
// Planted issues (what the engine should find):
//   W03 basic pay cut below the CoS salary in Oct and Nov 2026
//   W05 rostered at a site not on the CoS from 30 Nov 2026
//   W06 annualised pay below the £41,700 threshold, Sep to Nov 2026
//   W07 unauthorised absence 9 to 27 Nov 2026 (15 working days)
//   W08 rota hours 15% short in Sep 2026, 25% short in Nov 2026
//   W02 unpaid leave 3 Aug to 4 Sep 2026 (over 4 weeks in the year)
//   W10 CoS assigned before 4 April 2024: no threshold record in library v1.0
//   W11 expected start 9 Nov 2026, no payroll or rota record since
//   W04, W12 permission ending within 90 days (recheck reminders)
//   W12 occupation code missing from the CoS record

import type { Route } from "./rules";
import { monthEnd, monthStart, workingDaysIn } from "./calendar";

export type CoS = {
  id: string;
  assigned: string;
  firstCos: string;
  start: string;
  salary: number;
  weeklyHours: number;
  sites: string[];
  soc: string;
  jobTitle: string;
};

export type Worker = {
  id: string;
  ref: string;
  name: string;
  route: Route;
  site: string;
  permissionEnd: string;
  cos: CoS;
};

export type PayRecord = {
  id: string;
  workerId: string;
  month: string;
  basicPay: number;
  otherPay: number;
  paidHours: number;
};

export type RotaRecord = {
  id: string;
  workerId: string;
  month: string;
  hours: number;
  shifts: number;
  sites: { site: string; firstDate: string }[];
};

export type Absence = {
  id: string;
  workerId: string;
  type: "unauthorised" | "unpaid";
  from: string;
  to: string;
};

export type Employer = {
  name: string;
  sector: string;
  licence: string;
  sites: string[];
  asOf: string;
  months: string[];
};

const A = "Ashby Lane House, Leicester";
const B = "Willow Court, Loughborough";
const C = "Brookside Lodge, Hinckley";

export const EMPLOYER: Employer = {
  name: "Ashby Lane Care Group (example)",
  sector: "Adult social care",
  licence: "Worker licence, A-rated (sample)",
  sites: [A, B, C],
  asOf: "2026-12-11",
  months: [
    "2025-12",
    "2026-01",
    "2026-02",
    "2026-03",
    "2026-04",
    "2026-05",
    "2026-06",
    "2026-07",
    "2026-08",
    "2026-09",
    "2026-10",
    "2026-11",
  ],
};

type Seed = {
  id: string;
  name: string;
  jobTitle: string;
  soc: string;
  route: Route;
  site: string;
  firstCos: string;
  assigned: string;
  start?: string;
  salary: number;
  weeklyHours?: number;
  permissionEnd: string;
};

const SEEDS: Seed[] = [
  {
    id: "W01",
    name: "Grace Mensah",
    jobTitle: "Senior Care Worker",
    soc: "6136",
    route: "health_and_care",
    site: A,
    firstCos: "2024-09-02",
    assigned: "2024-09-02",
    salary: 27500,
    permissionEnd: "2028-08-31",
  },
  {
    id: "W02",
    name: "Joseph Okafor",
    jobTitle: "Care Worker",
    soc: "6135",
    route: "health_and_care",
    site: A,
    firstCos: "2024-11-04",
    assigned: "2024-11-04",
    salary: 25500,
    permissionEnd: "2029-11-30",
  },
  {
    id: "W03",
    name: "Amara Chukwu",
    jobTitle: "Senior Care Worker",
    soc: "6136",
    route: "health_and_care",
    site: B,
    firstCos: "2025-02-03",
    assigned: "2025-02-03",
    salary: 28000,
    permissionEnd: "2028-02-29",
  },
  {
    id: "W04",
    name: "Daniel Mwangi",
    jobTitle: "Care Worker",
    soc: "6135",
    route: "health_and_care",
    site: C,
    firstCos: "2024-06-03",
    assigned: "2024-06-03",
    salary: 25200,
    permissionEnd: "2027-02-08",
  },
  {
    id: "W05",
    name: "Fatima Bello",
    jobTitle: "Senior Care Worker",
    soc: "6136",
    route: "health_and_care",
    site: A,
    firstCos: "2025-01-06",
    assigned: "2025-01-06",
    salary: 27000,
    permissionEnd: "2028-01-31",
  },
  {
    id: "W06",
    name: "Rahul Menon",
    jobTitle: "Deputy Home Manager",
    soc: "1232",
    route: "skilled_worker",
    site: B,
    firstCos: "2025-10-01",
    assigned: "2025-10-01",
    salary: 42000,
    permissionEnd: "2030-09-30",
  },
  {
    id: "W07",
    name: "Esther Boateng",
    jobTitle: "Care Worker",
    soc: "6135",
    route: "health_and_care",
    site: B,
    firstCos: "2024-10-07",
    assigned: "2024-10-07",
    salary: 25000,
    permissionEnd: "2029-10-31",
  },
  {
    id: "W08",
    name: "Samuel Asante",
    jobTitle: "Care Worker",
    soc: "6135",
    route: "health_and_care",
    site: C,
    firstCos: "2025-03-03",
    assigned: "2025-03-03",
    salary: 25500,
    permissionEnd: "2028-03-31",
  },
  {
    id: "W09",
    name: "Ana Pereira",
    jobTitle: "Deputy Home Manager",
    soc: "1232",
    route: "skilled_worker",
    site: C,
    firstCos: "2023-02-01",
    assigned: "2025-09-01",
    salary: 32000,
    permissionEnd: "2030-08-31",
  },
  {
    id: "W10",
    name: "Tomasz Nowak",
    jobTitle: "Home Manager",
    soc: "1232",
    route: "skilled_worker",
    site: A,
    firstCos: "2023-06-12",
    assigned: "2023-06-12",
    salary: 34000,
    permissionEnd: "2028-06-30",
  },
  {
    id: "W11",
    name: "Mariam Yusuf",
    jobTitle: "Care Worker (in-country switch)",
    soc: "6135",
    route: "health_and_care",
    site: A,
    firstCos: "2026-10-12",
    assigned: "2026-10-12",
    start: "2026-11-09",
    salary: 25500,
    permissionEnd: "2031-11-08",
  },
  {
    id: "W12",
    name: "Peter Kamau",
    jobTitle: "Care Worker",
    soc: "",
    route: "health_and_care",
    site: B,
    firstCos: "2024-12-02",
    assigned: "2024-12-02",
    salary: 25000,
    permissionEnd: "2026-12-21",
  },
];

export const WORKERS: Worker[] = SEEDS.map((s, i) => ({
  id: s.id,
  ref: String(7300 + i * 7),
  name: s.name,
  route: s.route,
  site: s.site,
  permissionEnd: s.permissionEnd,
  cos: {
    id: `${s.id}-COS`,
    assigned: s.assigned,
    firstCos: s.firstCos,
    start: s.start ?? s.assigned,
    salary: s.salary,
    weeklyHours: s.weeklyHours ?? 37.5,
    sites: [s.site],
    soc: s.soc,
    jobTitle: s.jobTitle,
  },
}));

export const ABSENCES: Absence[] = [
  { id: "W02-ABS1", workerId: "W02", type: "unpaid", from: "2026-08-03", to: "2026-09-04" },
  { id: "W07-ABS1", workerId: "W07", type: "unauthorised", from: "2026-11-09", to: "2026-11-27" },
];

/** Basic pay overrides: the planted pay issues. */
const PAY_OVERRIDES: Record<string, number> = {
  "W03|2026-10": 2150,
  "W03|2026-11": 2150,
  "W06|2026-09": 3400,
  "W06|2026-10": 3400,
  "W06|2026-11": 3400,
};

/** Rota hours as a share of contracted hours: the planted hours issues. */
const ROTA_FACTOR: Record<string, number> = { "W08|2026-09": 0.85, "W08|2026-11": 0.75 };

/** Sites worked outside the CoS: the planted location issue. */
const EXTRA_SITES: Record<string, { site: string; firstDate: string }> = {
  "W05|2026-11": { site: B, firstDate: "2026-11-30" },
};

const round2 = (n: number) => Math.round(n * 100) / 100;

function absentWorkingDays(workerId: string, month: string): number {
  const from = monthStart(month);
  const to = monthEnd(month);
  return ABSENCES.filter((a) => a.workerId === workerId).reduce((n, a) => {
    const s = a.from > from ? a.from : from;
    const e = a.to < to ? a.to : to;
    return s <= e ? n + workingDaysIn(s, e).length : n;
  }, 0);
}

function build() {
  const pay: PayRecord[] = [];
  const rota: RotaRecord[] = [];
  for (const w of WORKERS) {
    for (const month of EMPLOYER.months) {
      if (monthEnd(month) < w.cos.start) continue; // not started yet
      if (w.id === "W11") continue; // planted: never started
      const key = `${w.id}|${month}`;
      const wd = workingDaysIn(monthStart(month), monthEnd(month)).length;
      const share = 1 - absentWorkingDays(w.id, month) / wd;
      const contracted = (w.cos.weeklyHours * 52) / 12;
      const basic = PAY_OVERRIDES[key] ?? round2((w.cos.salary / 12) * share);
      const hours = Math.round(contracted * share * 2) / 2;
      pay.push({
        id: `${w.id}-P${month.replace("-", "")}`,
        workerId: w.id,
        month,
        basicPay: basic,
        otherPay: month.endsWith("12") ? 120 : 0,
        paidHours: hours,
      });
      const rotaHours = Math.round(contracted * share * (ROTA_FACTOR[key] ?? 1) * 2) / 2;
      const firstDay = workingDaysIn(monthStart(month), monthEnd(month))[0];
      const sites = [{ site: w.site, firstDate: firstDay }];
      if (EXTRA_SITES[key]) sites.push(EXTRA_SITES[key]);
      rota.push({
        id: `${w.id}-R${month.replace("-", "")}`,
        workerId: w.id,
        month,
        hours: rotaHours,
        shifts: Math.round(rotaHours / 7.5),
        sites,
      });
    }
  }
  return { pay, rota };
}

const built = build();
export const PAYROLL: PayRecord[] = built.pay;
export const ROTA: RotaRecord[] = built.rota;
