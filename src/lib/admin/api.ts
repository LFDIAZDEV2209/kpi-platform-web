import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { z } from "zod";

import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { loginPathFor } from "@/lib/auth/redirect";
import { PATHNAME_HEADER, getSessionTokens } from "@/lib/auth/session";
import { toApiUsersParams, type UsersQuery } from "@/features/admin/schemas";
import {
  rolesSchema,
  usersPageSchema,
  type PagedResult,
  type Role,
  type UserSummary,
} from "@/types/admin";

export const ADMIN_API = "/api/v1/admin";

/**
 * Lecturas admin desde Server Components: llaman al API directamente con el bearer de la
 * cookie (el navegador no interviene). `proxy.ts` ya renovó el token si había expirado.
 * Un 401 a mitad de render (token revocado) envía a login; el resto de errores sube a `error.tsx`.
 */
async function adminGet<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const { accessToken } = await getSessionTokens();
  if (accessToken) {
    try {
      return await apiFetch(`${ADMIN_API}${path}`, {
        token: accessToken,
        schema,
      });
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
    }
  }
  const requested = (await headers()).get(PATHNAME_HEADER) ?? "/admin/users";
  redirect(loginPathFor(requested));
}

export function listUsers(
  query: UsersQuery,
): Promise<PagedResult<UserSummary>> {
  return adminGet(
    `/users?${toApiUsersParams(query).toString()}`,
    usersPageSchema,
  );
}

export function listRoles(): Promise<Role[]> {
  return adminGet("/roles", rolesSchema);
}
