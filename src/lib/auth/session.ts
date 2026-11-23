import "server-only";

import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearSessionCookies,
} from "@/lib/auth/cookies";
import { loginPathFor } from "@/lib/auth/redirect";
import { parseAccessToken, type Session } from "@/lib/auth/token";

export { refreshSession } from "@/lib/auth/refresh";
export type { Session } from "@/lib/auth/token";

/** Cabecera que `proxy.ts` añade con la ruta solicitada, para construir `?next=`. */
export const PATHNAME_HEADER = "x-kpi-pathname";

/** Sesión actual a partir de `kpi_at` (deduplicada por request). `null` si no hay o expiró. */
export const getSession = cache(async (): Promise<Session | null> => {
  const store = await cookies();
  return parseAccessToken(store.get(ACCESS_COOKIE)?.value);
});

/** Igual que `getSession`, pero redirige a `/login?next=<ruta>` si no hay sesión. */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (session) return session;
  const requested = (await headers()).get(PATHNAME_HEADER) ?? "/dashboard";
  redirect(loginPathFor(requested));
}

/** Tokens crudos para Route Handlers (nunca exponer al cliente). */
export async function getSessionTokens(): Promise<{
  accessToken: string | undefined;
  refreshToken: string | undefined;
}> {
  const store = await cookies();
  return {
    accessToken: store.get(ACCESS_COOKIE)?.value || undefined,
    refreshToken: store.get(REFRESH_COOKIE)?.value || undefined,
  };
}

/** Borra las cookies de sesión. Solo válido en Route Handlers / Server Functions. */
export async function clearSession(): Promise<void> {
  clearSessionCookies(await cookies());
}
