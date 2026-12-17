import { createFileRoute, Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth-context";
import { useCompliance } from "@/lib/compliance/store";
import {
  CHECK_LABEL,
  SEVERITY_ORDER,
  clockFor,
  statusOf,
  type Check,
  type Finding,
  type Severity,
} from "@/lib/compliance/engine";
import { formatMonth } from "@/lib/compliance/calendar";
import { ruleById } from "@/lib/compliance/rules";
import { ClockTicks, SampleDataNote, SeverityBadge, StatusBadge } from "@/components/compliance-ui";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/alerts")({
  head: () => ({ meta: [{ title: "Findings — CompliBridge AI" }] }),
  component: FindingsPage,
});

const SEVERITIES: Severity[] = ["critical", "high", "medium", "review", "task"];

function FindingsPage() {
  const { user } = useAuth();
  const { result, actions, setStatus, resetDemo } = useCompliance();
  const [status, setStatusFilter] = useState("open");
  const [check, setCheck] = useState("all");
  const [sev, setSev] = useState("all");

  const rows = result.findings
    .filter(
      (f) =>
        status === "all" ||
        (status === "open" ? statusOf(f, actions) === "open" : statusOf(f, actions) !== "open"),
    )
    .filter((f) => check === "all" || f.check === check)
    .filter((f) => sev === "all" || f.severity === sev)
    .sort((a, b) => {
      const ca = clockFor(a, result.asOf),
        cb = clockFor(b, result.asOf);
      const oa = ca?.overdue && statusOf(a, actions) === "open" ? 0 : 1;
      const ob = cb?.overdue && statusOf(b, actions) === "open" ? 0 : 1;
      return (
        oa - ob ||
        SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
        (a.deadline ?? "9").localeCompare(b.deadline ?? "9")
      );
    });

  const counts = SEVERITIES.map((s) => ({
    s,
    n: result.findings.filter((f) => f.severity === s && statusOf(f, actions) === "open").length,
  }));

  const act = (f: Finding, next: "reported" | "done" | "open") => {
    setStatus(f.id, next, user ? `${user.fullName}, ${user.role}` : "User");
    toast.success(
      next === "open"
        ? `Reopened: ${f.title}`
        : `${next === "reported" ? "Recorded as reported" : "Marked done"}: ${f.title}, ${f.workerName}`,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Findings and deadlines</h1>
          <p className="text-muted-foreground mt-1">
            Every finding states the rule, the expected value, the actual value and the records
            behind it.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            resetDemo();
            toast.success("Example actions restored");
          }}
        >
          Reset example actions
        </Button>
      </div>

      <SampleDataNote asOf={result.asOf} employer={result.employer.name} />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {counts.map(({ s, n }) => (
          <Card key={s} className="p-4 bg-gradient-card">
            <SeverityBadge severity={s} />
            <div className="text-2xl font-bold mt-2 tabular-nums">{n}</div>
            <div className="text-xs text-muted-foreground">open</div>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Select value={status} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="closed">Reported or done</SelectItem>
            <SelectItem value="all">All</SelectItem>
          </SelectContent>
        </Select>
        <Select value={check} onValueChange={setCheck}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All checks</SelectItem>
            {(Object.keys(CHECK_LABEL) as Check[]).map((c) => (
              <SelectItem key={c} value={c}>
                {CHECK_LABEL[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sev} onValueChange={setSev}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All severities</SelectItem>
            {SEVERITIES.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground self-center">
          {rows.length} finding{rows.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="space-y-3">
        {rows.length === 0 && (
          <Card className="p-8 text-center text-muted-foreground">
            No findings match these filters.
          </Card>
        )}
        {rows.map((f) => {
          const st = statusOf(f, actions);
          const a = actions[f.id];
          return (
            <Card key={f.id} className="p-5 bg-gradient-card">
              <div className="flex flex-wrap items-start gap-4">
                <div className="flex-1 min-w-64 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={f.severity} />
                    <Badge variant="outline" className="text-[10px]">
                      {CHECK_LABEL[f.check]}
                    </Badge>
                    <StatusBadge status={st} />
                  </div>
                  <div>
                    <div className="font-semibold">{f.title}</div>
                    <div className="text-sm text-muted-foreground">
                      <Link
                        to="/workers/$id"
                        params={{ id: f.workerId }}
                        className="hover:text-primary font-medium text-foreground"
                      >
                        {f.workerName}
                      </Link>
                      {f.period && <> · {formatMonth(f.period)}</>}
                    </div>
                  </div>
                  <dl className="grid sm:grid-cols-[90px_1fr] gap-x-3 gap-y-1 text-sm">
                    <dt className="text-muted-foreground">Expected</dt>
                    <dd>{f.expected}</dd>
                    <dt className="text-muted-foreground">Actual</dt>
                    <dd className="font-medium">{f.actual}</dd>
                    <dt className="text-muted-foreground">Rule</dt>
                    <dd className="flex flex-wrap gap-1">
                      {f.ruleIds.length === 0 && (
                        <span className="text-muted-foreground">none resolved</span>
                      )}
                      {f.ruleIds.map((id) => (
                        <span
                          key={id}
                          title={ruleById(id)?.source}
                          className="font-mono text-xs rounded bg-muted px-1.5 py-0.5"
                        >
                          {id}
                        </span>
                      ))}
                    </dd>
                    <dt className="text-muted-foreground">Records</dt>
                    <dd className="font-mono text-xs text-muted-foreground">
                      {f.sourceRecords.join(", ")}
                    </dd>
                  </dl>
                  {a && st !== "open" && (
                    <div className="text-xs text-success">
                      {st === "reported" ? "Reported" : "Done"} {a.at.slice(0, 10)} by {a.by}
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-3">
                  <ClockTicks
                    clock={clockFor(f, result.asOf)}
                    deadline={f.reportable ? f.deadline : null}
                    done={st !== "open"}
                  />
                  {st === "open" ? (
                    <Button
                      size="sm"
                      variant={f.reportable ? "default" : "outline"}
                      onClick={() => act(f, f.reportable ? "reported" : "done")}
                    >
                      {f.reportable ? "Record as reported" : "Mark done"}
                    </Button>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => act(f, "open")}>
                      Reopen
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
