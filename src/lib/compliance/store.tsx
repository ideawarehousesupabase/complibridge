// Single source of truth for every compliance screen. The engine output is
// computed once from the sample records; the only state the user changes is the
// action taken on each finding, and every screen (dashboard, findings, workers,
// audit, Health Score) recomputes from that same state.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  buildAudit,
  computeHealth,
  runEngine,
  type ActionRecord,
  type ActionStatus,
  type AuditEntry,
  type EngineResult,
  type Finding,
  type Health,
} from "./engine";
import { ABSENCES, EMPLOYER, PAYROLL, ROTA, WORKERS } from "./sample-data";

export const ENGINE_RESULT: EngineResult = runEngine({
  employer: EMPLOYER,
  workers: WORKERS,
  payroll: PAYROLL,
  rota: ROTA,
  absences: ABSENCES,
  asOf: EMPLOYER.asOf,
});

/** Example actions already taken by the sample employer before the as-of date. */
export function seedActions(r: EngineResult): Record<string, ActionRecord> {
  const pick = (code: string, workerId: string, period?: string) =>
    r.findings.find(
      (f) => f.code === code && f.workerId === workerId && (!period || f.period === period),
    );
  const seeds: [Finding | undefined, string][] = [
    [pick("UNPAID_LEAVE_OVER_4_WEEKS", "W02"), "2026-09-11"],
    [pick("PAY_BELOW_THRESHOLD", "W06", "2026-09"), "2026-10-09"],
    [pick("PAY_BELOW_COS", "W06", "2026-09"), "2026-10-09"],
    [pick("PAY_BELOW_THRESHOLD", "W06", "2026-10"), "2026-11-10"],
    [pick("PAY_BELOW_COS", "W06", "2026-10"), "2026-11-10"],
    [pick("UNAUTHORISED_ABSENCE", "W07"), "2026-12-03"],
  ];
  const out: Record<string, ActionRecord> = {};
  for (const [f, at] of seeds)
    if (f)
      out[f.id] = { findingId: f.id, status: "reported", at, by: "J. Harper, HR Manager (sample)" };
  return out;
}

const KEY = "complibridge_actions_v1";

type Ctx = {
  result: EngineResult;
  actions: Record<string, ActionRecord>;
  health: Health;
  audit: AuditEntry[];
  setStatus: (findingId: string, status: ActionStatus, by: string) => void;
  resetDemo: () => void;
};

const ComplianceCtx = createContext<Ctx | null>(null);

export function ComplianceProvider({ children }: { children: ReactNode }) {
  const result = ENGINE_RESULT;
  const [actions, setActions] = useState<Record<string, ActionRecord>>(() => seedActions(result));

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setActions(JSON.parse(raw));
    } catch {
      /* keep the seeds */
    }
  }, []);

  const persist = (next: Record<string, ActionRecord>) => {
    setActions(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };

  const setStatus = useCallback(
    (findingId: string, status: ActionStatus, by: string) => {
      const next = { ...actions };
      if (status === "open") delete next[findingId];
      // Actions are dated on the sample's as-of date so the clocks stay consistent.
      else
        next[findingId] = {
          findingId,
          status,
          at: `${result.asOf}T${new Date().toTimeString().slice(0, 5)}`,
          by,
        };
      persist(next);
    },
    [actions, result.asOf],
  );

  const resetDemo = useCallback(() => {
    localStorage.removeItem(KEY);
    setActions(seedActions(result));
  }, [result]);

  const health = useMemo(() => computeHealth(result, actions), [result, actions]);
  const audit = useMemo(() => buildAudit(result, actions), [result, actions]);

  return (
    <ComplianceCtx.Provider value={{ result, actions, health, audit, setStatus, resetDemo }}>
      {children}
    </ComplianceCtx.Provider>
  );
}

export function useCompliance(): Ctx {
  const c = useContext(ComplianceCtx);
  if (!c) throw new Error("useCompliance must be used inside ComplianceProvider");
  return c;
}
