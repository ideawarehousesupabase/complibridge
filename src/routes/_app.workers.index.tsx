import { createFileRoute, Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCompliance } from "@/lib/compliance/store";
import { isOpen, SEVERITY_ORDER, type Severity } from "@/lib/compliance/engine";
import { daysBetween, formatDate } from "@/lib/compliance/calendar";
import { SampleDataNote, SeverityBadge } from "@/components/compliance-ui";
import { Download, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/workers/")({
  head: () => ({ meta: [{ title: "Sponsored workers — CompliBridge AI" }] }),
  component: WorkersPage,
});

const ROUTE_LABEL = {
  skilled_worker: "Skilled Worker",
  health_and_care: "Health and Care",
} as const;

function WorkersPage() {
  const { result, actions } = useCompliance();
  const [search, setSearch] = useState("");
  const [site, setSite] = useState("all");

  const rows = result.workers
    .map((w) => {
      const open = result.findings.filter(
        (f) => f.workerId === w.id && isOpen(f, actions) && f.severity !== "task",
      );
      const worst = open
        .map((f) => f.severity)
        .sort((a, b) => SEVERITY_ORDER[a] - SEVERITY_ORDER[b])[0] as Severity | undefined;
      return { w, open: open.length, worst, daysLeft: daysBetween(result.asOf, w.permissionEnd) };
    })
    .filter(({ w }) => site === "all" || w.site === site)
    .filter(({ w }) => {
      const q = search.toLowerCase();
      return (
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.ref.includes(q) ||
        w.cos.jobTitle.toLowerCase().includes(q)
      );
    });

  const exportCsv = () => {
    const head = [
      "Ref",
      "Name",
      "Job title",
      "SOC",
      "Route",
      "Site",
      "CoS salary",
      "Weekly hours",
      "CoS assigned",
      "Threshold rule",
      "Permission end",
      "Open findings",
    ];
    const lines = rows.map(({ w, open }) =>
      [
        w.ref,
        w.name,
        w.cos.jobTitle,
        w.cos.soc,
        ROUTE_LABEL[w.route],
        w.site,
        w.cos.salary,
        w.cos.weeklyHours,
        w.cos.assigned,
        w.threshold.rule?.id ?? "none",
        w.permissionEnd,
        open,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "sponsored-workers.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("Downloaded sponsored-workers.csv");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Sponsored workers</h1>
          <p className="text-muted-foreground mt-1">
            CoS terms, the rule each worker is checked against, and open findings.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={exportCsv}>
          <Download className="size-4 mr-2" /> Export CSV
        </Button>
      </div>

      <SampleDataNote asOf={result.asOf} employer={result.employer.name} />

      <Card className="p-4 bg-gradient-card flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-56">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, reference or job title"
            className="pl-9"
          />
        </div>
        <Select value={site} onValueChange={setSite}>
          <SelectTrigger className="w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sites</SelectItem>
            {result.employer.sites.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Card>

      <Card className="bg-gradient-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Worker</TableHead>
                <TableHead>Route</TableHead>
                <TableHead className="text-right">CoS salary</TableHead>
                <TableHead>Threshold rule</TableHead>
                <TableHead>Site</TableHead>
                <TableHead>Permission end</TableHead>
                <TableHead>Open findings</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    No workers match.
                  </TableCell>
                </TableRow>
              )}
              {rows.map(({ w, open, worst, daysLeft }) => (
                <TableRow key={w.id} className="hover:bg-muted/50">
                  <TableCell>
                    <Link
                      to="/workers/$id"
                      params={{ id: w.id }}
                      className="font-medium hover:text-primary"
                    >
                      {w.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      {w.cos.jobTitle} · ref {w.ref}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{ROUTE_LABEL[w.route]}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    £{w.cos.salary.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    {w.threshold.rule ? (
                      <span className="font-mono text-xs rounded bg-muted px-1.5 py-0.5">
                        {w.threshold.rule.id}
                      </span>
                    ) : (
                      <Badge
                        variant="outline"
                        className="bg-warning/10 text-warning border-warning/30"
                      >
                        No rule
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {w.site.split(",")[0]}
                  </TableCell>
                  <TableCell className="text-sm">
                    {formatDate(w.permissionEnd)}
                    {daysLeft <= 90 && (
                      <div className="text-xs text-warning">{daysLeft} days left</div>
                    )}
                  </TableCell>
                  <TableCell>
                    {open === 0 ? (
                      <span className="text-sm text-success">None</span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums">{open}</span>
                        {worst && <SeverityBadge severity={worst} />}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
