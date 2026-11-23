import { Skeleton } from "@/components/ui/skeleton";
import { KpiCardSkeleton } from "@/features/dashboard/components/kpi-card";

export default function DashboardLoading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Cargando dashboard…</span>
      <div className="mb-8 flex flex-col gap-2.5" aria-hidden="true">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <KpiCardSkeleton key={index} />
        ))}
      </div>
      <Skeleton className="mt-8 h-64 w-full rounded-xl" aria-hidden="true" />
    </div>
  );
}
