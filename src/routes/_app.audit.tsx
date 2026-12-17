import { createFileRoute, Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCompliance } from "@/lib/compliance/store";
import { formatDate } from "@/lib/compliance/calendar";
import { SampleDataNote } from "@/components/compliance-ui";
import { Download, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/audit")({
  head: () => ({ meta: [{ title: "Audit trail — CompliBridge AI" }] }),
  component: AuditPage,
});

const KIND_LABEL = {
  RULE: "Rules",
  RECON: "Reconciliation",
  CLOCK: "Reporting clock",
  ACTION: "Action",
  RECORD: "Record",
} as const;

function AuditPage() {
  const { result, audit } = useCompliance();
  const [q, setQ] = useState("");
  const rows = audit.filter(
    (e) => !q || `${e.who} ${e.text}`.toLowerCase().includes(q.toLowerCase()),
  );

  const exportCsv = () => {
    const lines = rows.map((e) =>
      [e.at.replace("T", " "), e.who, KIND_LABEL[e.kind], e.text]
        .map((v) => `"${v.replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob([["Time,Who,Type,Entry", ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "audit-trail.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("Downloaded audit-trail.csv");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Audit trail</h1>
          <p className="text-muted-foreground mt-1">
            What the engine checked, which clocks it opened, and every action taken.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={exportCsv}>
          <Download className="size-4 mr-2" /> Export CSV
        </Button>
      </div>

      <SampleDataNote asOf={result.asOf} employer={result.employer.name} />

      <Card className="p-4 bg-gradient-card">
        <div className="relative">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search entries"
            className="pl-9"
          />
        </div>
      </Card>

      <Card className="p-6 bg-gradient-card">
        <div className="space-y-4">
          {rows.length === 0 && <p className="text-sm text-muted-foreground">No entries match.</p>}
          {rows.map((e, i) => (
            <div
              key={i}
              className="flex gap-4 items-start text-sm border-b last:border-0 pb-3 last:pb-0"
            >
              <div className="w-28 shrink-0 text-xs text-muted-foreground tabular-nums">
                {formatDate(e.at.slice(0, 10))}
                <div>{e.at.slice(11, 16)}</div>
              </div>
              <Badge variant="outline" className="shrink-0 text-[10px] w-28 justify-center">
                {KIND_LABEL[e.kind]}
              </Badge>
              <div className="flex-1 min-w-0">
                <div>{e.text}</div>
                <div className="text-xs text-muted-foreground">
                  {e.who}
                  {e.workerId && (
                    <>
                      {" "}
                      ·{" "}
                      <Link
                        to="/workers/$id"
                        params={{ id: e.workerId }}
                        className="hover:text-primary"
                      >
                        view worker
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
