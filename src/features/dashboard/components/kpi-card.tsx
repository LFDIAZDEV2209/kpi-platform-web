import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type KpiTone = "blue" | "green" | "yellow" | "cyan";

const TONE: Record<KpiTone, string> = {
  blue: "bg-tile-blue text-tile-blue-foreground",
  green: "bg-tile-green text-tile-green-foreground",
  yellow: "bg-tile-yellow text-tile-yellow-foreground",
  cyan: "bg-tile-cyan text-tile-cyan-foreground",
};

type KpiCardProps = {
  label: string;
  hint: string;
  icon: LucideIcon;
  tone: KpiTone;
  /** `null` = sin datos todavía. No se inventan métricas. */
  value: string | null;
};

export function KpiCard({
  label,
  hint,
  icon: Icon,
  tone,
  value,
}: KpiCardProps) {
  return (
    <Card className="h-full gap-3 px-4 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-raised sm:gap-4 sm:px-5 motion-reduce:hover:translate-y-0">
      <span
        aria-hidden="true"
        className={cn(
          "flex size-10 items-center justify-center rounded-2xl sm:size-11",
          TONE[tone],
        )}
      >
        <Icon className="size-5" strokeWidth={1.75} />
      </span>
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium text-muted-foreground">{label}</h3>
        {value === null ? (
          <p className="text-lg font-semibold tracking-tight text-muted-foreground">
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
      <Skeleton className="size-11 rounded-2xl" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-3 w-36" />
      </div>
    </Card>
  );
}
