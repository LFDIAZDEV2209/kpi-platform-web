import "server-only";

import type { NextResponse } from "next/server";

import { getSessionTokens } from "@/lib/auth/session";
import { parseAccessToken } from "@/lib/auth/token";
import {
  csrfRejected,
  isSameOriginRequest,
  toErrorResponse,
  unauthenticated,
} from "@/lib/bff/http";
import type { BffError } from "@/types/api";

type Handler = (context: { token: string }) => Promise<Response>;

/**
 * Envoltorio de Route Handlers que actúan sobre la cuenta propia (sesiones, etc.):
 * CSRF en métodos mutantes → access token vigente → bearer al API → errores normalizados.
 * Un 401 hace que el cliente renueve vía `/api/auth/refresh` y reintente una vez.
 */
export async function withSession(
  request: Request,
  handler: Handler,
): Promise<Response | NextResponse<BffError>> {
  const mutating = request.method !== "GET" && request.method !== "HEAD";
  if (mutating && !isSameOriginRequest(request)) return csrfRejected();

  const { accessToken } = await getSessionTokens();
  if (!accessToken || !parseAccessToken(accessToken)) return unauthenticated();

  try {
    return await handler({ token: accessToken });
  } catch (error) {
    return toErrorResponse(error);
  }
}
