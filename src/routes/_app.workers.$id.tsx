import { createFileRoute, Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCompliance } from "@/lib/compliance/store";
import { clockFor, statusOf, CODE_INFO } from "@/lib/compliance/engine";
import { daysBetween, formatDate, formatMonth, formatMonthShort } from "@/lib/compliance/calendar";
import { ClockTicks, SeverityBadge, StatusBadge } from "@/components/compliance-ui";
import { ArrowLeft } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export const Route = createFileRoute("/_app/workers/$id")({
  head: () => ({ meta: [{ title: "Worker — CompliBridge AI" }] }),
  component: WorkerDetail,
});

const ROUTE_LABEL = {
  skilled_worker: "Skilled Worker",
  health_and_care: "Health and Care Worker",
} as const;
const gbp = (n: number) =>
  `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function WorkerDetail() {
  const { id } = Route.useParams();
  const { result, actions } = useCompliance();
  const w = result.workers.find((x) => x.id === id);

  if (!w) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-semibold">Worker not found</h2>
        <Link to="/workers" className="text-primary text-sm mt-2 inline-block">
          Back to workers
        </Link>
      </div>
    );
  }

  const periods = result.periods.filter((p) => p.workerId === w.id);
  const findings = result.findings.filter((f) => f.workerId === w.id);
  const chart = periods.map((p) => ({
    month: formatMonthShort(p.month),
    "Basic pay": p.basicPay,
    "CoS salary (monthly)": p.cosMonthly,
    ...(p.thresholdMonthly ? { "Threshold (monthly)": p.thresholdMonthly } : {}),
  }));
  const daysLeft = daysBetween(result.asOf, w.permissionEnd);

  return (
    <div className="space-y-6">
      <Link
        to="/workers"
        className="text-sm text-muted-foreground hover:text-primary inline-flex items-center gap-1"
      >
        <ArrowLeft className="size-4" /> Back to workers
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{w.name}</h1>
          <p className="text-muted-foreground mt-1">
            {w.cos.jobTitle} · {w.site} · ref {w.ref}
          </p>
        </div>
        <Badge variant="outline">{ROUTE_LABEL[w.route]}</Badge>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 bg-gradient-card">
          <h3 className="font-semibold mb-3">Certificate of Sponsorship</h3>
          <dl className="grid grid-cols-[120px_1fr] gap-y-1.5 text-sm">
            <dt className="text-muted-foreground">CoS reference</dt>
            <dd className="font-mono text-xs self-center">{w.cos.id}</dd>
            <dt className="text-muted-foreground">Occupation code</dt>
            <dd>{w.cos.soc || <span className="text-warning">Missing</span>}</dd>
            <dt className="text-muted-foreground">Salary</dt>
            <dd>£{w.cos.salary.toLocaleString()} a year</dd>
            <dt className="text-muted-foreground">Weekly hours</dt>
            <dd>{w.cos.weeklyHours}</dd>
            <dt className="text-muted-foreground">Work location</dt>
            <dd>{w.cos.sites.join(", ")}</dd>
            <dt className="text-muted-foreground">Assigned</dt>
            <dd>{formatDate(w.cos.assigned)}</dd>
            <dt className="text-muted-foreground">First CoS</dt>
            <dd>{formatDate(w.cos.firstCos)}</dd>
            <dt className="text-muted-foreground">Start date</dt>
            <dd>{formatDate(w.cos.start)}</dd>
            <dt className="text-muted-foreground">Permission end</dt>
            <dd>
              {formatDate(w.permissionEnd)}
              {daysLeft <= 90 && <span className="text-warning"> · {daysLeft} days</span>}
            </dd>
          </dl>
        </Card>

        <Card className="p-6 bg-gradient-card lg:col-span-2">
          <h3 className="font-semibold">Rule resolution</h3>
          <p className="text-xs text-muted-foreground mb-3">
            The salary threshold is resolved from the date the CoS was assigned
          </p>
          {w.threshold.rule ? (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs rounded bg-muted px-1.5 py-0.5">
                  {w.threshold.rule.id}
                </span>
                <span className="font-semibold">£{w.threshold.annual.toLocaleString()} a year</span>
                {w.threshold.hourly && (
                  <span className="text-muted-foreground">and £{w.threshold.hourly} an hour</span>
                )}
                <Badge variant="outline" className="text-[10px]">
                  {w.threshold.rule.status}
                </Badge>
              </div>
              <p className="text-muted-foreground">{w.threshold.reason}</p>
              <p className="text-xs text-muted-foreground">
                Source: {w.threshold.rule.source}. In force {formatDate(w.threshold.rule.from)}
                {w.threshold.rule.to ? ` to ${formatDate(w.threshold.rule.to)}` : " onwards"};
                recorded {formatDate(w.threshold.rule.recorded)}.
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">
              <div className="font-medium text-warning">No threshold rule resolved</div>
              <p className="text-muted-foreground mt-1">
                {w.threshold.reason} The salary threshold is not checked for this worker until the
                adviser confirms the rule; the CoS salary duty still applies.
              </p>
            </div>
          )}
          {chart.length > 0 && (
            <div className="mt-5">
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 250)" />
                  <XAxis dataKey="month" fontSize={11} stroke="oklch(0.5 0.02 250)" />
                  <YAxis
                    fontSize={11}
                    stroke="oklch(0.5 0.02 250)"
                    tickFormatter={(v) => `£${Math.round(v).toLocaleString("en-GB")}`}
                    width={64}
                    domain={["auto", "auto"]}
                  />
                  <Tooltip
                    formatter={(v) => gbp(Number(v))}
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid oklch(0.92 0.01 250)",
                      background: "white",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line
                    type="linear"
                    dataKey="Basic pay"
                    stroke="oklch(0.55 0.2 260)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="stepAfter"
                    dataKey="CoS salary (monthly)"
                    stroke="oklch(0.62 0.16 155)"
                    strokeDasharray="5 4"
                    dot={false}
                  />
                  <Line
                    type="stepAfter"
                    dataKey="Threshold (monthly)"
                    stroke="oklch(0.58 0.22 25)"
                    strokeDasharray="2 3"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <Card className="p-6 bg-gradient-card">
        <h3 className="font-semibold mb-3">Findings ({findings.length})</h3>
        {findings.length === 0 ? (
          <p className="text-sm text-muted-foreground">No findings in the periods checked.</p>
        ) : (
          <div className="divide-y">
            {findings.map((f) => {
              const st = statusOf(f, actions);
              return (
                <div key={f.id} className="py-3 flex flex-wrap gap-4 items-start">
                  <div className="flex gap-2 items-center w-40">
                    <SeverityBadge severity={f.severity} />
                    <StatusBadge status={st} />
                  </div>
                  <div className="flex-1 min-w-56 text-sm">
                    <div className="font-medium">
                      {f.title}
                      {f.period && (
                        <span className="text-muted-foreground font-normal">
                          {" "}
                          · {formatMonth(f.period)}
                        </span>
                      )}
                    </div>
                    <div className="text-muted-foreground">Expected {f.expected}</div>
                    <div>Actual {f.actual}</div>
                    <div className="text-xs text-muted-foreground mt-1 font-mono">
                      {[...f.ruleIds, ...f.sourceRecords].join(" · ")}
                    </div>
                  </div>
                  <ClockTicks
                    clock={clockFor(f, result.asOf)}
                    deadline={f.reportable ? f.deadline : null}
                    done={st !== "open"}
                  />
                </div>
              );
            })}
          </div>
        )}
        <Link to="/alerts" className="text-xs text-primary font-medium mt-3 inline-block">
          Act on findings
        </Link>
      </Card>

      {periods.length > 0 && (
        <Card className="bg-gradient-card overflow-hidden">
          <div className="p-6 pb-2">
            <h3 className="font-semibold">Pay periods checked</h3>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead className="text-right">Basic pay</TableHead>
                  <TableHead className="text-right">CoS monthly</TableHead>
                  <TableHead className="text-right">Threshold monthly</TableHead>
                  <TableHead className="text-right">Paid hours</TableHead>
                  <TableHead className="text-right">Rota hours</TableHead>
                  <TableHead>Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {periods.map((p) => (
                  <TableRow key={p.month}>
                    <TableCell>{formatMonth(p.month)}</TableCell>
                    <TableCell className="text-right tabular-nums">{gbp(p.basicPay)}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {gbp(p.cosMonthly)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {p.thresholdMonthly ? gbp(p.thresholdMonthly) : "not resolved"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{p.paidHours}</TableCell>
                    <TableCell className="text-right tabular-nums">{p.rotaHours}</TableCell>
                    <TableCell>
                      {p.findingCodes.length === 0 ? (
                        <span className="text-success text-sm">Clean</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {p.findingCodes.map((c) => (
                            <SeverityBadge key={c} severity={CODE_INFO[c].severity} />
                          ))}
                          <span className="text-xs text-muted-foreground self-center">
                            {p.findingCodes.map((c) => CODE_INFO[c].title).join("; ")}
                          </span>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
}
