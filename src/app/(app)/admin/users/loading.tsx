import { Skeleton } from "@/components/ui/skeleton";
import { UsersTableSkeleton } from "@/features/admin/components/users-table-skeleton";

export default function AdminUsersLoading() {
  return (
    <>
      <div className="mb-8 flex flex-col gap-2.5" aria-hidden="true">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row" aria-hidden="true">
        <Skeleton className="h-10 w-full sm:max-w-88" />
        <Skeleton className="h-10 w-full sm:w-44" />
        <Skeleton className="h-10 w-full sm:w-44" />
      </div>
      <UsersTableSkeleton />
    </>
  );
}
