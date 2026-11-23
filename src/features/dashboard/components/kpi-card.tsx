import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type KpiCardProps = {
  label: string;
  hint: string;
  icon: LucideIcon;
  /** `null` = sin datos todavía. No se inventan métricas. */
  value: string | null;
};

export function KpiCard({ label, hint, icon: Icon, value }: KpiCardProps) {
  return (
    <Card className="h-full gap-3 px-4 sm:gap-4 sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-xl bg-accent text-primary sm:size-10"
        >
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium text-muted-foreground">{label}</h3>
        {value === null ? (
          <p className="text-xl font-semibold tracking-tight text-muted-foreground/80 sm:text-2xl">
            Sin datos
          </p>
        ) : (
          <p className="text-3xl font-semibold tracking-tight tabular-nums">
            {value}
          </p>
        )}
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
    </Card>
  );
}

export function KpiCardSkeleton() {
  return (
    <Card className="h-full gap-4 px-5" aria-hidden="true">
      <Skeleton className="size-10 rounded-xl" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-3 w-36" />
      </div>
    </Card>
  );
}
