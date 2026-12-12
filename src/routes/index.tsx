import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PublicHeader, PublicFooter } from "@/components/PublicLayout";
import { ENGINE_RESULT, seedActions } from "@/lib/compliance/store";
import { clockFor, computeHealth, isOpen } from "@/lib/compliance/engine";
import {
  Bell, FileCheck2, HeartPulse, UtensilsCrossed, ArrowRight, Check, Sparkles,
  Scale, CalendarClock, Gauge, Receipt, ShieldAlert, Clock,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CompliBridge AI — UK Immigration Compliance Platform" },
      { name: "description", content: "CompliBridge AI checks each sponsored worker's pay, hours, role and work location against their Certificate of Sponsorship and the Immigration Rules that apply to them." },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Receipt, title: "Payroll & rota reconciliation", desc: "Each pay period, compares actual pay, hours, role and work location with the worker's Certificate of Sponsorship." },
  { icon: Scale, title: "Effective-dated rules", desc: "Applies the salary threshold, going rate and transitional rules in force for each worker, based on when their CoS was assigned." },
  { icon: CalendarClock, title: "10-working-day reporting clock", desc: "A reportable change starts the deadline, assigns an owner and records the action taken." },
  { icon: Gauge, title: "Sponsor Licence Health Score", desc: "Five published components, banded green, amber and red, explainable line by line." },
  { icon: Bell, title: "Right-to-work rechecks", desc: "Reminders at 90, 60, 30 and 14 days before each worker's permission ends." },
  { icon: FileCheck2, title: "Audit trail", desc: "Every finding traced to the payroll or rota record and the rule version behind it." },
];

const sectors = [
  { icon: HeartPulse, name: "Social care", desc: "Care homes and home care providers with sponsored care and nursing staff." },
  { icon: UtensilsCrossed, name: "Hospitality", desc: "Hotels, restaurants and groups with sponsored chefs and managers." },
];

// The example dashboard is computed by the same engine as the app.
const EXAMPLE = (() => {
  const actions = seedActions(ENGINE_RESULT);
  const health = computeHealth(ENGINE_RESULT, actions);
  const due = ENGINE_RESULT.findings.filter((f) => f.reportable && isOpen(f, actions));
  const overdue = due.filter((f) => clockFor(f, ENGINE_RESULT.asOf)?.overdue).length;
  return { health, due: due.length, overdue };
})();

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero opacity-[0.08]" />
        <div className="absolute top-20 -right-40 size-[500px] rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 size-[500px] rounded-full bg-chart-5/20 blur-3xl" />
        <div className="container relative mx-auto px-4 py-20 md:py-32">
          <div className="max-w-4xl mx-auto text-center">
            <Badge variant="outline" className="mb-6 px-3 py-1 glass">
              <Sparkles className="size-3 mr-1.5 text-primary" /> For UK sponsor licence holders
            </Badge>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.05]">
              Stay <span className="bg-gradient-hero bg-clip-text text-transparent">audit-ready</span><br />
              every single day.
            </h1>
            <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              CompliBridge AI checks each sponsored worker's actual pay, hours, role and work location
              against their Certificate of Sponsorship and the Immigration Rules that apply to them,
              using the payroll and rota data you already have.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/signup">
                <Button size="lg" className="bg-gradient-hero hover:opacity-90 shadow-glow w-full sm:w-auto">
                  Start free trial <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
              <Link to="/about">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">See platform</Button>
              </Link>
            </div>
            <div className="mt-12 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><Check className="size-4 text-success" /> Explainable, rule-by-rule findings</span>
              <span className="flex items-center gap-1.5"><Check className="size-4 text-success" /> No bank details imported</span>
              <span className="flex items-center gap-1.5"><Check className="size-4 text-success" /> 30-day free trial</span>
            </div>
          </div>

          {/* Dashboard Preview */}
          <div className="mt-16 max-w-5xl mx-auto">
            <div className="glass rounded-2xl shadow-soft p-2 ring-1 ring-primary/10">
              <div className="rounded-xl bg-card overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 border-b">
                  <div className="size-3 rounded-full bg-destructive/60" />
                  <div className="size-3 rounded-full bg-warning/60" />
                  <div className="size-3 rounded-full bg-success/60" />
                  <div className="ml-3 text-xs text-muted-foreground">Example dashboard</div>
                </div>
                <div className="p-6 grid md:grid-cols-3 gap-4">
                  {[
                    { label: "Pay periods checked", value: String(ENGINE_RESULT.stats.periodsChecked), trend: `${ENGINE_RESULT.stats.workers} sponsored workers` },
                    { label: "Open reporting deadlines", value: String(EXAMPLE.due), trend: `${EXAMPLE.overdue} overdue` },
                    { label: "Health Score", value: String(Math.round(EXAMPLE.health.score)), trend: EXAMPLE.health.band[0].toUpperCase() + EXAMPLE.health.band.slice(1) },
                  ].map((k) => (
                    <Card key={k.label} className="p-4 bg-gradient-card">
                      <div className="text-xs text-muted-foreground">{k.label}</div>
                      <div className="text-3xl font-bold mt-1">{k.value}</div>
                      <div className="text-xs text-success mt-1">{k.trend}</div>
                    </Card>
                  ))}
                  <div className="md:col-span-3 h-32 rounded-lg bg-gradient-to-r from-primary/10 via-chart-5/10 to-success/10 grid place-items-center text-muted-foreground text-sm">
                    Findings by check: salary · hours · role · location · absence · start · permission
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <Badge variant="outline" className="mb-3">Features</Badge>
          <h2 className="text-3xl md:text-5xl font-bold">Find breaches in your own payroll data</h2>
          <p className="mt-4 text-muted-foreground">Continuous checks against your sponsor duties, instead of spreadsheets and calendar reminders.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <Card key={f.title} className="p-6 bg-gradient-card hover:shadow-soft transition group">
              <div className="size-11 rounded-lg bg-primary/10 grid place-items-center mb-4 group-hover:bg-gradient-hero group-hover:shadow-glow transition">
                <f.icon className="size-5 text-primary group-hover:text-primary-foreground transition" />
              </div>
              <h3 className="font-semibold text-lg">{f.title}</h3>
              <p className="text-sm text-muted-foreground mt-2">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Sectors */}
      <section className="bg-card border-y">
        <div className="container mx-auto px-4 py-20">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-3">Who it's for</Badge>
            <h2 className="text-3xl md:text-4xl font-bold">Built for small and medium sponsors</h2>
            <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">Where sponsored workers are a large share of the workforce and compliance sits with a busy HR or operations manager.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {sectors.map((s) => (
              <div key={s.name} className="text-center p-6 rounded-xl bg-background border hover:border-primary/30 transition">
                <div className="size-12 mx-auto rounded-full bg-gradient-hero grid place-items-center mb-3 shadow-soft">
                  <s.icon className="size-6 text-primary-foreground" />
                </div>
                <h4 className="font-semibold">{s.name}</h4>
                <p className="text-sm text-muted-foreground mt-1">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="container mx-auto px-4 py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <Badge variant="outline" className="mb-3">Why it matters now</Badge>
            <h2 className="text-3xl md:text-4xl font-bold">Sponsor duties now live in your payroll</h2>
            <p className="mt-4 text-muted-foreground">The breaches that cost licences are usually in data you already hold: a short pay period, a change of site, missed hours.</p>
            <ul className="mt-6 space-y-3">
              {[
                "Pay at least the salary on the Certificate of Sponsorship in every pay period",
                "Report changes to salary, role or work location within 10 working days",
                "Workers on different rule sets, depending on when their CoS was assigned",
                "Show a compliance officer which rule applied on any past date",
              ].map((b) => (
                <li key={b} className="flex gap-3"><Check className="size-5 text-success shrink-0 mt-0.5" /> <span>{b}</span></li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Clock, label: "Working days to report a change", value: "10" },
              { icon: Receipt, label: "Salary check", value: "Every pay period" },
              { icon: Gauge, label: "Published Health Score components", value: "5" },
              { icon: ShieldAlert, label: "Permission reminders (days)", value: "90·60·30·14" },
            ].map((s) => (
              <Card key={s.label} className="p-6 bg-gradient-card">
                <s.icon className="size-6 text-primary mb-3" />
                <div className="text-2xl font-bold">{s.value}</div>
                <div className="text-xs text-muted-foreground uppercase tracking-wide">{s.label}</div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 pb-20">
        <div className="rounded-3xl bg-gradient-hero p-12 md:p-16 text-center shadow-glow relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,white,transparent_40%)] opacity-10" />
          <h2 className="relative text-3xl md:text-5xl font-bold text-primary-foreground">See where your licence stands</h2>
          <p className="relative mt-4 text-primary-foreground/80 max-w-xl mx-auto">Start a 30-day free trial and get your first compliance baseline from your own payroll and rota data.</p>
          <Link to="/signup" className="relative inline-block mt-8">
            <Button size="lg" variant="secondary" className="shadow-soft">Start free trial <ArrowRight className="ml-2 size-4" /></Button>
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
