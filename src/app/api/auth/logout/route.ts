import { apiSend } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { AUTH_API } from "@/lib/auth/refresh";
import { clearSession, getSessionTokens } from "@/lib/auth/session";
import { csrfRejected, isSameOriginRequest } from "@/lib/bff/http";

/**
 * POST /api/auth/logout — revoca el refresh en el API (best effort) y borra cookies.
 * Las cookies se borran siempre: un API caído no debe impedir cerrar sesión en el navegador.
 */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return csrfRejected();

  const { accessToken, refreshToken } = await getSessionTokens();
  if (accessToken && refreshToken) {
    try {
      await apiSend(`${AUTH_API}/logout`, {
        token: accessToken,
        body: { refreshToken },
      });
    } catch (error) {
      // Best effort explícito: el refresh caducará solo (7 días) si el API no responde.
      if (!(error instanceof ApiError)) throw error;
    }
  }

  await clearSession();
  return new Response(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
}
