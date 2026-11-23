import "server-only";

import { authedGet } from "@/lib/api/authed";
import { toApiUsersParams, type UsersQuery } from "@/features/admin/schemas";
import {
  rolesSchema,
  usersPageSchema,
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
