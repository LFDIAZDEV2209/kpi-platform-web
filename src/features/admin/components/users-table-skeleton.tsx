import { Skeleton } from "@/components/ui/skeleton";

const ROWS = 6;

export function UsersTableSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Cargando usuarios…</span>
      <div
        aria-hidden="true"
        className="overflow-hidden rounded-2xl border bg-card shadow-soft"
      >
        <div className="flex h-10 items-center gap-4 border-b bg-muted/40 px-4">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="hidden h-3 w-16 md:block" />
          <Skeleton className="h-3 w-14" />
        </div>
        {Array.from({ length: ROWS }, (_, index) => (
          <div
            key={index}
            className="flex items-center gap-4 border-b px-4 py-3.5 last:border-b-0"
          >
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56 max-w-full" />
            </div>
            <Skeleton className="hidden h-5 w-20 rounded-full md:block" />
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="hidden h-4 w-24 lg:block" />
            <Skeleton className="size-8 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
