import "server-only";

import { apiFetch } from "@/lib/api/client";
import { tokenResponseSchema, type TokenResponse } from "@/types/api";

export const AUTH_API = "/api/v1/auth";

/**
 * Deduplicación de refresh por instancia. El refresh token rota en cada uso y el API
 * revoca toda la familia si recibe uno ya rotado; varias peticiones concurrentes con el
 * mismo `kpi_rt` (navegación + prefetch RSC) dispararían esa detección y cerrarían la sesión.
 * Se comparte la misma promesa y se conserva el resultado unos segundos para las rezagadas.
 *
 * Limitación: es memoria local del proceso. Con varias instancias se requiere afinidad de
 * sesión o una ventana de gracia de reutilización en el API.
 */
const RESULT_TTL_MS = 10_000;
const inflight = new Map<string, Promise<TokenResponse>>();

/** POST `/auth/refresh` con el refresh token. Lanza `ApiError` si el API lo rechaza. */
export function refreshSession(refreshToken: string): Promise<TokenResponse> {
  const existing = inflight.get(refreshToken);
  if (existing) return existing;

  const promise = apiFetch(`${AUTH_API}/refresh`, {
    method: "POST",
    body: { refreshToken },
    schema: tokenResponseSchema,
  });
  inflight.set(refreshToken, promise);
  promise.then(
    () => setTimeout(() => inflight.delete(refreshToken), RESULT_TTL_MS),
    () => inflight.delete(refreshToken),
  );
  return promise;
}
