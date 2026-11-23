import "server-only";

import { authedGet } from "@/lib/api/authed";
import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { getSessionTokens } from "@/lib/auth/session";
import {
  toApiAccessRequestParams,
  toApiUsersParams,
  type AccessRequestsQuery,
  type UsersQuery,
} from "@/features/admin/schemas";
import {
  accessRequestsPageSchema,
  rolesSchema,
  usersPageSchema,
  type AccessRequestItem,
  type PagedResult,
  type Role,
  type UserSummary,
} from "@/types/admin";

export const ADMIN_API = "/api/v1/admin";

/** Lecturas admin desde Server Components (ver `authedGet`). */
export function listUsers(
  query: UsersQuery,
): Promise<PagedResult<UserSummary>> {
  return authedGet(
    `${ADMIN_API}/users?${toApiUsersParams(query).toString()}`,
    usersPageSchema,
  );
}

export function listRoles(): Promise<Role[]> {
  return authedGet(`${ADMIN_API}/roles`, rolesSchema);
}

export function listAccessRequests(
  query: AccessRequestsQuery,
): Promise<PagedResult<AccessRequestItem>> {
  return authedGet(
    `${ADMIN_API}/access-requests?${toApiAccessRequestParams(query).toString()}`,
    accessRequestsPageSchema,
  );
}

/**
 * Pendientes para el badge del menú. Tolerante: si el API falla o no responde, el shell no se
 * rompe (devuelve 0). Solo se llama con permiso `users.write`.
 */
export async function countPendingAccessRequests(): Promise<number> {
  const { accessToken } = await getSessionTokens();
  if (!accessToken) return 0;
  try {
    const page = await apiFetch(
      `${ADMIN_API}/access-requests?status=pending&page=1&pageSize=1`,
      {
        token: accessToken,
        schema: accessRequestsPageSchema,
        timeoutMs: 3_000,
      },
    );
    return page.totalItems;
  } catch (error) {
    if (error instanceof ApiError) return 0;
    throw error;
  }
}
