import {
  CircleAlertIcon,
  CircleCheckIcon,
  CircleXIcon,
  ClockIcon,
  Loader2Icon,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { Progress } from "@/components/ui/progress";
import { formatNumber } from "@/features/admin/format";
import { cn } from "@/lib/utils";

export type StatusTone =
  "pending" | "running" | "success" | "warning" | "error";

export type StatusDescriptor = { label: string; tone: StatusTone };

const TONE_ICON: Record<StatusTone, LucideIcon> = {
  pending: ClockIcon,
  running: Loader2Icon,
  success: CircleCheckIcon,
  warning: CircleAlertIcon,
  error: CircleXIcon,
};

const TONE_CLASS: Record<StatusTone, string> = {
  pending: "bg-muted text-muted-foreground",
  running: "bg-accent text-foreground",
  success: "bg-accent text-foreground",
  warning: "bg-chart-3/15 text-foreground",
  error: "bg-destructive/10 text-destructive",
};

const TONE_ICON_CLASS: Record<StatusTone, string> = {
  pending: "",
  running: "animate-spin text-brand",
  success: "text-brand",
  warning: "text-chart-3",
  error: "",
};

export function StatusPill({ status }: { status: StatusDescriptor }) {
  const Icon = TONE_ICON[status.tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        TONE_CLASS[status.tone],
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("size-3.5", TONE_ICON_CLASS[status.tone])}
      />
      {status.label}
    </span>
  );
}

export type Counter = {
  label: string;
  value: number;
  tone?: "default" | "success" | "error";
};

type JobProgressCardProps = {
  title: string;
  status: StatusDescriptor;
  /** 0–100; `null` = indeterminado (en cola, total aún desconocido). */
  percent: number | null;
  counters: readonly Counter[];
  meta?: ReactNode;
  actions?: ReactNode;
};

/**
 * Tarjeta de progreso compartida por importaciones y correos masivos. El estado se anuncia en
 * una región `aria-live` educada para lectores de pantalla.
 */
export function JobProgressCard({
  title,
  status,
  percent,
  counters,
  meta,
  actions,
}: JobProgressCardProps) {
  return (
    <section
      aria-labelledby="job-progress-title"
      className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <h2
            id="job-progress-title"
            className="truncate text-base font-semibold"
          >
            {title}
          </h2>
          {meta ? (
            <div className="text-xs text-muted-foreground">{meta}</div>
          ) : null}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <span className="sr-only">Estado: </span>
          <StatusPill status={status} />
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-muted-foreground">Progreso</span>
          <span className="font-mono tabular-nums">
            {percent === null ? "—" : `${Math.round(percent)} %`}
          </span>
        </div>
        <Progress
          value={percent ?? undefined}
          aria-label={`Progreso de ${title}`}
          className="h-2"
        />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {counters.map((counter) => (
          <div
            key={counter.label}
            className="rounded-lg bg-muted/50 px-3 py-2.5"
          >
            <dt className="text-xs text-muted-foreground">{counter.label}</dt>
            <dd
              className={cn(
                "font-mono text-lg font-medium tabular-nums",
                counter.tone === "error" &&
                  counter.value > 0 &&
                  "text-destructive",
              )}
            >
              {formatNumber(counter.value)}
            </dd>
          </div>
        ))}
      </dl>

      {actions ? (
        <div className="mt-5 flex flex-wrap gap-2">{actions}</div>
      ) : null}
    </section>
  );
}
