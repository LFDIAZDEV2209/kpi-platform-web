import "server-only";

import { authedGet } from "@/lib/api/authed";
import { AUTH_API } from "@/lib/auth/refresh";
import { authSessionsSchema, type AuthSessions } from "@/types/sessions";

/** Sesiones activas de la cuenta (lectura en servidor con el bearer de la cookie). */
export function listSessions(): Promise<AuthSessions> {
  return authedGet(`${AUTH_API}/sessions`, authSessionsSchema);
}
