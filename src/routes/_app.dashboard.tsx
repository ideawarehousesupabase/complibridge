import { createFileRoute, Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useCompliance } from "@/lib/compliance/store";
import { CHECK_LABEL, clockFor, isOpen, statusOf, type Check } from "@/lib/compliance/engine";
import { formatDate } from "@/lib/compliance/calendar";
import {
  BAND_STYLE,
  ClockTicks,
  HealthBars,
  SampleDataNote,
  SeverityBadge,
} from "@/components/compliance-ui";
import {
  Users,
  CalendarClock,
  AlertTriangle,
  FileCheck2,
  ClipboardList,
  FileText,
} from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — CompliBridge AI" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  const { result, actions, health, audit } = useCompliance();
  const open = result.findings.filter((f) => isOpen(f, actions));
  const openReportable = open.filter((f) => f.reportable);
  const overdue = openReportable.filter((f) => clockFor(f, result.asOf)?.overdue);
  const upcoming = openReportable
    .filter((f) => !clockFor(f, result.asOf)?.overdue)
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));
  const band = BAND_STYLE[health.band];

  const checks = Object.keys(CHECK_LABEL) as Check[];
  const byCheck = checks.map((c) => ({
    check: CHECK_LABEL[c],
    open: open.filter((f) => f.check === c && f.severity !== "task").length,
    closed: result.findings.filter((f) => f.check === c && !isOpen(f, actions)).length,
  }));

  const kpis = [
    {
      label: "Sponsored workers",
      value: result.stats.workers,
      note: `${result.employer.sites.length} sites`,
      icon: Users,
      tone: "text-primary",
    },
    {
      label: "Pay periods checked",
      value: result.stats.periodsChecked,
      note: `${result.stats.shifts.toLocaleString()} rota shifts`,
      icon: ClipboardList,
      tone: "text-primary",
    },
    {
      label: "Open findings",
      value: open.length,
      note: `${result.stats.findings} raised in total`,
      icon: AlertTriangle,
      tone: open.length ? "text-warning" : "text-success",
    },
    {
      label: "Reports due",
      value: openReportable.length,
      note: upcoming[0] ? `next by ${formatDate(upcoming[0].deadline!)}` : "none open",
      icon: CalendarClock,
      tone: "text-chart-5",
    },
    {
      label: "Reports overdue",
      value: overdue.length,
      note: overdue.length ? "past the 10-working-day limit" : "none",
      icon: FileCheck2,
      tone: overdue.length ? "text-destructive" : "text-success",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back{user ? `, ${user.fullName.split(" ")[0]}` : ""}
          </h1>
          <p className="text-muted-foreground mt-1">
            {result.employer.name} · {result.employer.sector} · {result.employer.licence}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/report">
            <Button variant="outline" size="sm">
              <FileText className="size-4 mr-2" /> Health Report
            </Button>
          </Link>
          <Link to="/alerts">
            <Button size="sm" className="bg-gradient-hero shadow-soft">
              Review findings
            </Button>
          </Link>
        </div>
      </div>

      <SampleDataNote asOf={result.asOf} employer={result.employer.name} />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpis.map((k) => (
          <Card key={k.label} className="p-5 bg-gradient-card">
            <div
              className={cn(
                "size-10 rounded-lg bg-primary/10 grid place-items-center mb-3",
                k.tone,
              )}
            >
              <k.icon className="size-5" />
            </div>
            <div className="text-2xl font-bold tabular-nums">{k.value}</div>
            <div className="text-xs text-muted-foreground mt-1">{k.label}</div>
            <div className={cn("text-[11px] mt-2", k.tone)}>{k.note}</div>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 bg-gradient-card">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold">Sponsor Licence Health Score</h3>
              <p className="text-xs text-muted-foreground">Five published components</p>
            </div>
            <Badge variant="outline" className={band.badge}>
              {band.label}
            </Badge>
          </div>
          <div className="flex items-baseline gap-2 my-4">
            <span className={cn("text-5xl font-bold tabular-nums", band.text)}>
              {Math.round(health.score)}
            </span>
            <span className="text-sm text-muted-foreground">/ 100</span>
          </div>
          <HealthBars health={health} />
          <p className="text-[11px] text-muted-foreground mt-4">
            Green 80 and above · Amber 60 to 79 · Red below 60
          </p>
        </Card>

        <Card className="p-6 lg:col-span-2 bg-gradient-card">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-semibold">Reporting deadlines</h3>
            <Link to="/alerts" className="text-xs text-primary font-medium">
              All findings
            </Link>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            Each reportable finding opens a 10-working-day clock (bank holidays excluded)
          </p>
          {overdue.length + upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reports outstanding.</p>
          ) : (
            <div className="divide-y">
              {[...overdue, ...upcoming].slice(0, 7).map((f) => (
                <div key={f.id} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <SeverityBadge severity={f.severity} />
                  <div className="flex-1 min-w-48">
                    <div className="text-sm font-medium">{f.title}</div>
                    <Link
                      to="/workers/$id"
                      params={{ id: f.workerId }}
                      className="text-xs text-muted-foreground hover:text-primary"
                    >
                      {f.workerName}
                    </Link>
                  </div>
                  <ClockTicks clock={clockFor(f, result.asOf)} deadline={f.deadline} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 bg-gradient-card">
          <h3 className="font-semibold">Findings by check</h3>
          <p className="text-xs text-muted-foreground mb-4">
            Open and closed, excluding recheck reminders
          </p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={byCheck} layout="vertical" margin={{ left: 10 }}>
              <XAxis
                type="number"
                allowDecimals={false}
                stroke="oklch(0.5 0.02 250)"
                fontSize={11}
              />
              <YAxis
                type="category"
                dataKey="check"
                width={95}
                stroke="oklch(0.5 0.02 250)"
                fontSize={11}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid oklch(0.92 0.01 250)",
                  background: "white",
                }}
              />
              <Bar dataKey="open" stackId="a" name="Open" fill="oklch(0.75 0.16 75)" />
              <Bar
                dataKey="closed"
                stackId="a"
                name="Reported or done"
                fill="oklch(0.62 0.16 155)"
                radius={[0, 6, 6, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-6 bg-gradient-card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold">Audit trail</h3>
              <p className="text-xs text-muted-foreground">
                Written by the engine and by each action taken
              </p>
            </div>
            <Link to="/audit" className="text-xs text-primary font-medium">
              Full log
            </Link>
          </div>
          <div className="space-y-3">
            {audit.slice(0, 6).map((e, i) => (
              <div key={i} className="flex gap-3 items-start text-sm">
                <div className="text-xs text-muted-foreground w-28 shrink-0 tabular-nums">
                  {formatDate(e.at.slice(0, 10))}
                </div>
                <Badge variant="outline" className="text-[10px] shrink-0">
                  {e.kind}
                </Badge>
                <div className="flex-1 min-w-0">
                  <span className="text-muted-foreground">{e.who}: </span>
                  {e.text}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-6 bg-gradient-card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Workers needing attention</h3>
          <Link to="/workers" className="text-xs text-primary font-medium">
            All workers
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {result.workers
            .map((w) => ({
              w,
              n: open.filter((f) => f.workerId === w.id && f.severity !== "task").length,
            }))
            .filter((x) => x.n > 0)
            .sort((a, b) => b.n - a.n)
            .map(({ w, n }) => (
              <Link
                key={w.id}
                to="/workers/$id"
                params={{ id: w.id }}
                className="rounded-lg border bg-background/50 p-3 hover:border-primary/40 transition"
              >
                <div className="text-sm font-medium">{w.name}</div>
                <div className="text-xs text-muted-foreground">
                  {w.cos.jobTitle} · {w.site.split(",")[0]}
                </div>
                <div className="text-xs mt-1">
                  {n} open finding{n === 1 ? "" : "s"}
                  {result.findings.some(
                    (f) =>
                      f.workerId === w.id &&
                      statusOf(f, actions) === "open" &&
                      f.severity === "critical",
                  ) && <span className="text-destructive"> · critical</span>}
                </div>
              </Link>
            ))}
        </div>
      </Card>
    </div>
  );
}
