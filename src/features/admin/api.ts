import type { CreateUserRequest } from "@/features/admin/schemas";
import { bffRequest, type BffResult } from "@/lib/bff/browser";
import { createdUserSchema } from "@/types/admin";

/** Cliente de las rutas BFF admin (navegador). Renueva sesión ante 401 y reintenta una vez. */

const withRetry = { retryOnUnauthorized: true } as const;

function userPath(id: string, action: string): string {
  return `/api/admin/users/${encodeURIComponent(id)}/${action}`;
}

export function createUser(
  input: CreateUserRequest,
): Promise<BffResult<{ userId: string }>> {
  return bffRequest("/api/admin/users", {
    json: input,
    schema: createdUserSchema,
    ...withRetry,
  });
}

export function resetUserPassword(id: string): Promise<BffResult<undefined>> {
  return bffRequest(userPath(id, "reset-password"), withRetry);
}

export function setUserActive(
  id: string,
  active: boolean,
): Promise<BffResult<undefined>> {
  return bffRequest(
    userPath(id, active ? "activate" : "deactivate"),
    withRetry,
  );
}

export function updateUserRoles(
  id: string,
  roles: string[],
): Promise<BffResult<undefined>> {
  return bffRequest(userPath(id, "roles"), {
    method: "PUT",
    json: { roles },
    ...withRetry,
  });
}
