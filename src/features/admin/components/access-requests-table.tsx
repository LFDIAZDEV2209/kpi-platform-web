import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AccessRequestStatusBadge } from "@/features/admin/components/access-request-status";
import { ReviewAccessRequestDialog } from "@/features/admin/components/review-access-request-dialog";
import { formatDate, fullName } from "@/features/admin/format";
import type { AccessRequestItem, Role } from "@/types/admin";

/** Cola de solicitudes. En móvil, empresa y fecha pasan bajo el nombre (sin scroll horizontal). */
export function AccessRequestsTable({
  requests,
  roles,
  caption,
}: {
  requests: readonly AccessRequestItem[];
  roles: readonly Role[];
  caption: string;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
      <Table
        className="max-sm:table-fixed"
        containerClassName="max-h-[min(70vh,48rem)] overflow-y-auto"
      >
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader className="bg-card shadow-[0_1px_0_var(--border)] max-sm:sr-only sm:sticky sm:top-0 sm:z-10 [&_tr]:bg-muted/50">
          <TableRow>
            <TableHead scope="col" className="pl-4">
              Solicitante
            </TableHead>
            <TableHead scope="col" className="hidden md:table-cell">
              Empresa
            </TableHead>
            <TableHead scope="col" className="hidden sm:table-cell">
              Estado
            </TableHead>
            <TableHead scope="col" className="hidden lg:table-cell">
              Recibida
            </TableHead>
            <TableHead scope="col" className="w-28 pr-4 text-right">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((request) => (
            <TableRow key={request.id}>
              <TableCell className="py-3 pl-4 whitespace-normal">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-medium">
                    {fullName(request)}
                  </span>
                  <span className="truncate text-[0.8125rem] text-muted-foreground">
                    {request.email}
                  </span>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 lg:hidden">
                    <span className="sm:hidden">
                      <AccessRequestStatusBadge status={request.status} />
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Recibida {formatDate(request.createdAt)}
                    </span>
                  </div>
                  {request.message ? (
                    <span className="mt-1 line-clamp-1 text-xs text-muted-foreground max-md:hidden">
                      “{request.message}”
                    </span>
                  ) : null}
                </div>
              </TableCell>
              <TableCell className="hidden text-muted-foreground md:table-cell">
                {request.companyName || "No indicada"}
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <AccessRequestStatusBadge status={request.status} />
              </TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums lg:table-cell">
                <time dateTime={request.createdAt}>
                  {formatDate(request.createdAt)}
                </time>
              </TableCell>
              <TableCell className="w-28 pr-4 text-right">
                <ReviewAccessRequestDialog request={request} roles={roles} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
