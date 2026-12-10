import { createFileRoute } from "@tanstack/react-router";
import { PublicHeader, PublicFooter } from "@/components/PublicLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Bell, Bot, Check, FileCheck2, Upload, Database, Lock } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [
    { title: "Platform — CompliBridge AI" },
    { name: "description", content: "How CompliBridge AI checks payroll and rota data against each sponsored worker's Certificate of Sponsorship." },
  ]}),
  component: About,
});

function About() {
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <section className="container mx-auto px-4 py-20">
        <div className="max-w-3xl mx-auto text-center">
          <Badge variant="outline" className="mb-4">About the platform</Badge>
          <h1 className="text-4xl md:text-5xl font-bold">Built for UK sponsor licence holders</h1>
          <p className="mt-6 text-lg text-muted-foreground">
            CompliBridge AI protects sponsor licences by checking each sponsored worker's pay, hours, role and work location
            against their Certificate of Sponsorship and the version of the Immigration Rules that applies to them.
            It was shaped by a study of ten UK sponsor licence holders in social care and hospitality.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mt-16">
          {[
            { icon: ShieldCheck, t: "Explainable checks", d: "Every finding states the rule, the expected value, the actual value and the difference. Your staff review findings before acting." },
            { icon: Bot, t: "AI where it helps", d: "AI proposes how your payroll and rota columns map, and you confirm. Findings come from fixed checks, and no personal data is sent to a language model." },
            { icon: Lock, t: "Data kept to a minimum", d: "Only the payroll fields the checks need: worker reference, pay period, pay elements, hours and absence codes. No bank details." },
          ].map((b) => (
            <Card key={b.t} className="p-6 bg-gradient-card">
              <b.icon className="size-8 text-primary mb-3" />
              <h3 className="font-semibold text-lg">{b.t}</h3>
              <p className="text-sm text-muted-foreground mt-2">{b.d}</p>
            </Card>
          ))}
        </div>

        <div className="mt-20">
          <h2 className="text-3xl font-bold text-center mb-10">How it works</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { icon: Database, t: "1. Add CoS records", d: "Occupation code, salary, hours, work location and key dates for each sponsored worker." },
              { icon: Upload, t: "2. Upload payroll & rota", d: "Each pay period, by file upload. Confirm the column mapping once." },
              { icon: Bell, t: "3. Act on findings", d: "Alerts, with a 10-working-day reporting clock where a report is due." },
              { icon: FileCheck2, t: "4. Show your evidence", d: "Health Score, audit trail and a printable Health Report." },
            ].map((s) => (
              <div key={s.t} className="text-center">
                <div className="size-14 mx-auto rounded-2xl bg-gradient-hero grid place-items-center shadow-soft mb-3">
                  <s.icon className="size-6 text-primary-foreground" />
                </div>
                <h4 className="font-semibold">{s.t}</h4>
                <p className="text-sm text-muted-foreground mt-1">{s.d}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-20 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="text-3xl font-bold">Features at a glance</h2>
            <p className="text-muted-foreground mt-3">For HR and operations managers, compliance officers, directors and your immigration adviser.</p>
          </div>
          <ul className="space-y-3">
            {[
              "Salary, hours, role, location, absence, start-date and permission checks every pay period",
              "Salary thresholds and going rates resolved from each CoS assignment date",
              "10-working-day reporting clock, excluding bank holidays",
              "Sponsor Licence Health Score with five published components",
              "Right-to-work recheck reminders at 90, 60, 30 and 14 days",
              "Audit trail linking each finding to its source record and rule version",
            ].map((f) => (
              <li key={f} className="flex gap-3 items-start">
                <Check className="size-4 text-primary mt-1 shrink-0" /> {f}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
