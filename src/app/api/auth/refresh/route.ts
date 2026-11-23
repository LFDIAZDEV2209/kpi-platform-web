import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { writeSessionCookies } from "@/lib/auth/cookies";
import {
  clearSession,
  getSessionTokens,
  refreshSession,
} from "@/lib/auth/session";
import { ApiError } from "@/lib/api/errors";
import {
  NO_STORE,
  csrfRejected,
  errorResponse,
  isSameOriginRequest,
  toErrorResponse,
  toSessionUser,
  unauthenticated,
} from "@/lib/bff/http";

/** POST /api/auth/refresh — rota ambos tokens con `kpi_rt`. Si falla, limpia cookies y 401. */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return csrfRejected();

  const { refreshToken } = await getSessionTokens();
  if (!refreshToken) {
    await clearSession();
    return unauthenticated();
  }

  try {
    const result = await refreshSession(refreshToken);
    writeSessionCookies(await cookies(), result);
    return NextResponse.json(
      { user: toSessionUser(result.user) },
      { headers: NO_STORE },
    );
  } catch (error) {
    // Errores de red/timeout no invalidan la sesión: el refresh puede reintentarse.
    if (error instanceof ApiError && error.status >= 500)
      return toErrorResponse(error);
    await clearSession();
    if (error instanceof ApiError) {
      // `session_expired`: el API cerró la sesión por inactividad o vida absoluta.
      return errorResponse({
        title: "Tu sesión expiró",
        status: 401,
        code:
          error.code === "session_expired"
            ? "session_expired"
            : "unauthenticated",
      });
    }
    throw error;
  }
}
