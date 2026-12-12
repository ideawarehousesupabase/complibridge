import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ActionStatus, Clock, Health, Severity } from "@/lib/compliance/engine";
import { formatDate } from "@/lib/compliance/calendar";

const SEV_STYLE: Record<Severity, string> = {
  critical: "bg-destructive/15 text-destructive border-destructive/30",
  high: "bg-warning/15 text-warning border-warning/30",
  medium: "bg-chart-5/15 text-chart-5 border-chart-5/30",
  review: "bg-muted text-muted-foreground border-border",
  task: "bg-primary/10 text-primary border-primary/20",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <Badge variant="outline" className={cn("capitalize", SEV_STYLE[severity])}>
      {severity}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: ActionStatus }) {
  const style =
    status === "open"
      ? "bg-background text-foreground border-border"
      : "bg-success/10 text-success border-success/20";
  return (
    <Badge variant="outline" className={style}>
      {status === "open" ? "Open" : status === "reported" ? "Reported" : "Done"}
    </Badge>
  );
}

export const BAND_STYLE = {
  green: {
    text: "text-success",
    bg: "bg-success",
    badge: "bg-success/10 text-success border-success/20",
    label: "Green",
  },
  amber: {
    text: "text-warning",
    bg: "bg-warning",
    badge: "bg-warning/10 text-warning border-warning/20",
    label: "Amber",
  },
  red: {
    text: "text-destructive",
    bg: "bg-destructive",
    badge: "bg-destructive/10 text-destructive border-destructive/20",
    label: "Red",
  },
} as const;

export function bandOf(value: number): keyof typeof BAND_STYLE {
  return value >= 80 ? "green" : value >= 60 ? "amber" : "red";
}

/** Ten ticks, one per working day of the reporting window. */
export function ClockTicks({
  clock,
  deadline,
  done,
}: {
  clock: Clock | null;
  deadline: string | null;
  done?: boolean;
}) {
  if (!clock || !deadline)
    return <span className="text-xs text-muted-foreground">No report needed</span>;
  const tone = done
    ? "bg-success"
    : clock.overdue
      ? "bg-destructive"
      : clock.left <= 2
        ? "bg-warning"
        : "bg-primary";
  return (
    <div className="space-y-1">
      <div className="flex gap-0.5" title={`${clock.used} of 10 working days used`}>
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={cn("h-1.5 w-2.5 rounded-sm", i < clock.used ? tone : "bg-muted")}
          />
        ))}
      </div>
      <div
        className={cn(
          "text-[11px]",
          done
            ? "text-success"
            : clock.overdue
              ? "text-destructive font-medium"
              : "text-muted-foreground",
        )}
      >
        {done
          ? `Done · due ${formatDate(deadline)}`
          : clock.overdue
            ? `Overdue by ${-clock.left} working day${clock.left === -1 ? "" : "s"} · ${formatDate(deadline)}`
            : `${clock.left} working day${clock.left === 1 ? "" : "s"} left · ${formatDate(deadline)}`}
      </div>
    </div>
  );
}

export function HealthBars({ health }: { health: Health }) {
  return (
    <div className="space-y-3">
      {health.components.map((c) => {
        const band = BAND_STYLE[bandOf(c.value)];
        return (
          <div key={c.key}>
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-medium">
                {c.label}{" "}
                <span className="text-muted-foreground font-normal">· weight {c.weight}%</span>
              </span>
              <span className={cn("font-semibold tabular-nums", band.text)}>{c.value}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                className={cn("h-full rounded-full", band.bg)}
                style={{ width: `${c.value}%` }}
              />
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">{c.detail}</div>
          </div>
        );
      })}
    </div>
  );
}

export function SampleDataNote({ asOf, employer }: { asOf: string; employer: string }) {
  return (
    <div className="rounded-lg border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
      Example data for <span className="font-medium text-foreground">{employer}</span>, checked as
      at {formatDate(asOf)}. Names and figures are made up. Rules are draft records awaiting adviser
      sign-off.
    </div>
  );
}
