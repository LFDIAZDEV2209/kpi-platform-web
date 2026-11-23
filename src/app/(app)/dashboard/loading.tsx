import { Skeleton } from "@/components/ui/skeleton";
import { KpiCardSkeleton } from "@/features/dashboard/components/kpi-card";

export default function DashboardLoading() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-8">
      <span className="sr-only">Cargando dashboard…</span>
      <Skeleton className="h-60 w-full rounded-3xl" aria-hidden="true" />
      <div className="flex flex-col gap-4" aria-hidden="true">
        <Skeleton className="h-6 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <KpiCardSkeleton key={index} />
          ))}
        </div>
      </div>
      <Skeleton className="h-48 w-full rounded-2xl" aria-hidden="true" />
    </div>
  );
}
