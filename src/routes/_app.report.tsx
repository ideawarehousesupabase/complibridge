import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCompliance } from "@/lib/compliance/store";
import { CHECK_LABEL, statusOf, type Check } from "@/lib/compliance/engine";
import { formatDate, formatMonth } from "@/lib/compliance/calendar";
import { RULE_LIBRARY_VERSION } from "@/lib/compliance/rules";
import { BAND_STYLE, HealthBars, SeverityBadge, StatusBadge } from "@/components/compliance-ui";
import { Printer } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/report")({
  head: () => ({ meta: [{ title: "Sponsor Licence Health Report — CompliBridge AI" }] }),
  component: ReportPage,
});

function ReportPage() {
  const { result, actions, health } = useCompliance();
  const band = BAND_STYLE[health.band];
  const checks = Object.keys(CHECK_LABEL) as Check[];
  const months = result.employer.months;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-bold">Sponsor Licence Health Report</h1>
          <p className="text-muted-foreground mt-1">
            One view for directors and compliance visits.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="size-4 mr-2" /> Print or save as PDF
        </Button>
      </div>

      <Card className="p-6 bg-gradient-card">
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Employer</div>
            <div className="text-lg font-semibold">{result.employer.name}</div>
            <div className="text-sm text-muted-foreground">
              {result.employer.licence} · {result.employer.sites.length} sites
            </div>
            <div className="text-sm text-muted-foreground mt-2">
              Periods {formatMonth(months[0])} to {formatMonth(months[months.length - 1])} · as at{" "}
              {formatDate(result.asOf)} · rule library v{RULE_LIBRARY_VERSION} (draft)
            </div>
          </div>
          <div className="text-right">
            <div className={cn("text-5xl font-bold tabular-nums", band.text)}>
              {Math.round(health.score)}
            </div>
            <Badge variant="outline" className={band.badge}>
              {band.label}
            </Badge>
          </div>
        </div>
      </Card>

      <Card className="p-6 bg-gradient-card">
        <h3 className="font-semibold mb-4">Score components</h3>
        <HealthBars health={health} />
      </Card>

      <Card className="p-6 bg-gradient-card">
        <h3 className="font-semibold mb-3">What was checked</h3>
        <div className="grid sm:grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-2xl font-bold tabular-nums">{result.stats.workers}</div>
            <div className="text-muted-foreground">sponsored workers</div>
          </div>
          <div>
            <div className="text-2xl font-bold tabular-nums">{result.stats.periodsChecked}</div>
            <div className="text-muted-foreground">pay periods reconciled</div>
          </div>
          <div>
            <div className="text-2xl font-bold tabular-nums">
              {result.stats.shifts.toLocaleString()}
            </div>
            <div className="text-muted-foreground">rota shifts</div>
          </div>
        </div>
        <div className="mt-4 grid sm:grid-cols-3 gap-2 text-sm">
          {checks.map((c) => {
            const n = result.findings.filter((f) => f.check === c).length;
            return (
              <div
                key={c}
                className="flex justify-between rounded border bg-background/50 px-3 py-2"
              >
                <span>{CHECK_LABEL[c]}</span>
                <span className="text-muted-foreground tabular-nums">
                  {n} finding{n === 1 ? "" : "s"}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="bg-gradient-card overflow-hidden">
        <div className="p-6 pb-2">
          <h3 className="font-semibold">Findings and actions</h3>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Finding</TableHead>
              <TableHead>Worker</TableHead>
              <TableHead>Due</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Owner</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.findings.map((f) => {
              const st = statusOf(f, actions);
              const a = actions[f.id];
              return (
                <TableRow key={f.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={f.severity} />
                      <span className="text-sm">{f.title}</span>
                    </div>
                    <div className="text-xs text-muted-foreground font-mono mt-1">
                      {f.ruleIds.join(", ") || "no rule resolved"}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {f.workerName}
                    {f.period && (
                      <div className="text-xs text-muted-foreground">{formatMonth(f.period)}</div>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">
                    {f.deadline ? formatDate(f.deadline) : "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={st} />
                    {a && st !== "open" && (
                      <div className="text-xs text-muted-foreground mt-1">
                        {formatDate(a.at.slice(0, 10))}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {a?.by ?? "HR Manager"}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      <p className="text-xs text-muted-foreground">
        Example data; names and figures are made up. Findings support the employer's own decisions
        and the advice of its regulated adviser. Rule records are drafts prepared from published
        Home Office sources and are released to employers only after sign-off by an adviser
        registered with the Immigration Advice Authority.
      </p>
    </div>
  );
}
