import { bffRequest, type BffResult } from "@/lib/bff/browser";

/** Acciones sobre sesiones propias (navegador). Renueva ante 401 y reintenta una vez. */

export function revokeSession(id: string): Promise<BffResult<undefined>> {
  return bffRequest(`/api/auth/sessions/${encodeURIComponent(id)}`, {
    method: "DELETE",
    retryOnUnauthorized: true,
  });
}

export function revokeOtherSessions(): Promise<BffResult<undefined>> {
  return bffRequest("/api/auth/sessions", {
    method: "DELETE",
    retryOnUnauthorized: true,
  });
}
