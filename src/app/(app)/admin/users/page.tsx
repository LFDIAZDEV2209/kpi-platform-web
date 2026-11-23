import { SearchXIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { CreateUserDialog } from "@/features/admin/components/create-user-dialog";
import { Pagination } from "@/features/admin/components/pagination";
import { UsersFilters } from "@/features/admin/components/users-filters";
import { UsersTable } from "@/features/admin/components/users-table";
import { UsersTableSkeleton } from "@/features/admin/components/users-table-skeleton";
import { usersQuerySchema, type UsersQuery } from "@/features/admin/schemas";
import { listRoles, listUsers } from "@/lib/admin/api";
import { PERMISSIONS, hasPermission } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/auth/session";
import { firstParam, type SearchParams } from "@/lib/search-params";
import type { PagedResult, Role, UserSummary } from "@/types/admin";

export const metadata: Metadata = { title: "Usuarios" };

function hrefForPage(query: UsersQuery, page: number): string {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.role) params.set("role", query.role);
  if (query.status !== "all") params.set("status", query.status);
  if (query.pageSize !== 20) params.set("pageSize", String(query.pageSize));
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/users?${qs}` : "/admin/users";
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const raw = await searchParams;
  const query = usersQuerySchema.parse({
    page: firstParam(raw.page),
    pageSize: firstParam(raw.pageSize),
    search: firstParam(raw.search),
    role: firstParam(raw.role),
    status: firstParam(raw.status),
  });

  // Ambas lecturas arrancan en paralelo; la tabla se transmite dentro de Suspense.
  const usersPromise = listUsers(query);
  usersPromise.catch(() => undefined); // el error se gestiona al consumirla en <UsersResults>
  const [session, roles] = await Promise.all([requireSession(), listRoles()]);
  const canWrite = hasPermission(session, PERMISSIONS.usersWrite);

  return (
    <>
      <PageHeader
        eyebrow="Administración"
        title="Usuarios"
        description="Da de alta personas, asigna roles y controla el acceso a la plataforma."
        actions={canWrite ? <CreateUserDialog roles={roles} /> : undefined}
      />

      <UsersFilters roles={roles} query={query} />

      <Suspense
        key={hrefForPage(query, query.page)}
        fallback={<UsersTableSkeleton />}
      >
        <UsersResults
          usersPromise={usersPromise}
          query={query}
          roles={roles}
          canWrite={canWrite}
          currentUserId={session.userId}
        />
      </Suspense>
    </>
  );
}

async function UsersResults({
  usersPromise,
  query,
  roles,
  canWrite,
  currentUserId,
}: {
  usersPromise: Promise<PagedResult<UserSummary>>;
  query: UsersQuery;
  roles: Role[];
  canWrite: boolean;
  currentUserId: string;
}) {
  const result = await usersPromise;
  const filtered = Boolean(
    query.search || query.role || query.status !== "all",
  );

  if (result.items.length === 0) {
    return filtered ? (
      <EmptyState
        icon={SearchXIcon}
        title="Ningún usuario coincide con los filtros"
        description="Prueba con otro término de búsqueda o quita alguno de los filtros aplicados."
        action={
          <Button asChild variant="outline">
            <Link href="/admin/users">Limpiar filtros</Link>
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={UsersIcon}
        title="Aún no hay usuarios"
        description={
          canWrite
            ? "Crea el primer usuario con el botón “Nuevo usuario”."
            : "Cuando se den de alta usuarios aparecerán aquí."
        }
      />
    );
  }

  return (
    <>
      <UsersTable
        users={result.items}
        roles={roles}
        canWrite={canWrite}
        currentUserId={currentUserId}
        caption={`Usuarios, página ${result.page} de ${Math.max(result.totalPages, 1)}`}
      />
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        totalItems={result.totalItems}
        totalPages={result.totalPages}
        hrefFor={(page) => hrefForPage(query, page)}
        noun="usuarios"
      />
    </>
  );
}
