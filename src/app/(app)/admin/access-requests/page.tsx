import { InboxIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/layout/empty-state";
import { Forbidden } from "@/components/layout/forbidden";
import { PageHeader } from "@/components/layout/page-header";
import { AccessRequestsTable } from "@/features/admin/components/access-requests-table";
import { Pagination } from "@/features/admin/components/pagination";
import {
  ACCESS_REQUEST_FILTERS,
  accessRequestsQuerySchema,
  type AccessRequestFilter,
  type AccessRequestsQuery,
} from "@/features/admin/schemas";
import { listAccessRequests, listRoles } from "@/lib/admin/api";
import { PERMISSIONS, hasPermission } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/auth/session";
import { firstParam, type SearchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Solicitudes de acceso" };

const FILTER_LABELS: Record<AccessRequestFilter, string> = {
  pending: "Pendientes",
  approved: "Aprobadas",
  rejected: "Rechazadas",
  all: "Todas",
};

const EMPTY_COPY: Record<AccessRequestFilter, { title: string; body: string }> =
  {
    pending: {
      title: "No hay solicitudes pendientes",
      body: "Cuando alguien solicite acceso desde la pantalla de inicio de sesión, aparecerá aquí para que la revises.",
    },
    approved: {
      title: "Aún no hay solicitudes aprobadas",
      body: "Las aprobadas quedarán registradas aquí.",
    },
    rejected: {
      title: "No hay solicitudes rechazadas",
      body: "Las rechazadas quedarán registradas aquí con su revisión.",
    },
    all: {
      title: "Aún no hay solicitudes",
      body: "Las solicitudes de acceso aparecerán aquí.",
    },
  };

function hrefFor(status: AccessRequestFilter, page = 1): string {
  const params = new URLSearchParams();
  if (status !== "pending") params.set("status", status);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/access-requests?${qs}` : "/admin/access-requests";
}

export default async function AccessRequestsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await requireSession();
  if (!hasPermission(session, PERMISSIONS.usersWrite)) {
    return <Forbidden permission={PERMISSIONS.usersWrite} />;
  }

  const raw = await searchParams;
  const query: AccessRequestsQuery = accessRequestsQuerySchema.parse({
    status: firstParam(raw.status),
    page: firstParam(raw.page),
  });
  const [result, roles] = await Promise.all([
    listAccessRequests(query),
    listRoles(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Administración"
        title="Solicitudes de acceso"
        description="El ERP no permite autoregistro. Revisa quién pidió acceso, aprueba con los roles adecuados o rechaza con un motivo."
      />

      <nav
        aria-label="Filtrar por estado"
        className="mb-5 flex flex-wrap gap-2"
      >
        {ACCESS_REQUEST_FILTERS.map((status) => {
          const active = status === query.status;
          return (
            <Link
              key={status}
              href={hrefFor(status)}
              aria-current={active ? "page" : undefined}
              scroll={false}
              className={cn(
                "inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                active
                  ? "border-transparent bg-primary text-primary-foreground shadow-soft"
                  : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {FILTER_LABELS[status]}
            </Link>
          );
        })}
      </nav>

      {result.items.length === 0 ? (
        <EmptyState
          icon={InboxIcon}
          title={EMPTY_COPY[query.status].title}
          description={EMPTY_COPY[query.status].body}
        />
      ) : (
        <>
          <AccessRequestsTable
            requests={result.items}
            roles={roles}
            caption={`Solicitudes ${FILTER_LABELS[query.status].toLowerCase()}, página ${result.page} de ${Math.max(result.totalPages, 1)}`}
          />
          <Pagination
            page={result.page}
            pageSize={result.pageSize}
            totalItems={result.totalItems}
            totalPages={result.totalPages}
            hrefFor={(page) => hrefFor(query.status, page)}
            noun="solicitudes"
          />
        </>
      )}
    </>
  );
}
