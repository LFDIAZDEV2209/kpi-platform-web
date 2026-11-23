import type { LucideIcon } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card className="gap-3">
      <CardHeader className="grid-cols-[1fr_auto] items-center">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
        <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="flex flex-col gap-1.5">
        {value === null ? (
          <>
            <p className="font-mono text-2xl font-medium tracking-tight text-muted-foreground tabular-nums">
              <span aria-hidden="true">—</span>
              <span className="sr-only">Sin datos</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Sin datos todavía · {hint}
            </p>
          </>
        ) : (
          <>
            <p className="font-mono text-2xl font-medium tracking-tight tabular-nums">
              {value}
            </p>
            <p className="text-xs text-muted-foreground">{hint}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function KpiCardSkeleton() {
  return (
    <Card className="gap-3" aria-hidden="true">
      <CardHeader className="grid-cols-[1fr_auto] items-center">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="size-4 rounded-sm" />
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <Skeleton className="h-7 w-20" />
        <Skeleton className="h-3 w-40" />
      </CardContent>
    </Card>
  );
}
