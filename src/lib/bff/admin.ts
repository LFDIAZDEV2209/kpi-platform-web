import "server-only";

import type { NextResponse } from "next/server";

import { hasPermission, type Permission } from "@/lib/auth/permissions";
import { getSessionTokens } from "@/lib/auth/session";
import { parseAccessToken } from "@/lib/auth/token";
import {
  csrfRejected,
  errorResponse,
  isSameOriginRequest,
  toErrorResponse,
  unauthenticated,
} from "@/lib/bff/http";
import type { BffError } from "@/types/api";

type AdminContext = { token: string };
type Handler = (context: AdminContext) => Promise<Response>;

/**
 * Envoltorio común de los Route Handlers admin:
 * 1) CSRF en métodos mutantes, 2) sesión vigente, 3) permiso (comodín `*` incluido),
 * 4) mapeo de `ApiError` a la respuesta pública. El API vuelve a autorizar con el bearer.
 */
export async function withAdmin(
  request: Request,
  permission: Permission,
  handler: Handler,
): Promise<Response | NextResponse<BffError>> {
  const mutating = request.method !== "GET" && request.method !== "HEAD";
  if (mutating && !isSameOriginRequest(request)) return csrfRejected();

  const { accessToken } = await getSessionTokens();
  const session = parseAccessToken(accessToken);
  if (!accessToken || !session) return unauthenticated();
  if (!hasPermission(session, permission)) {
    return errorResponse({
      title: "Sin permiso",
      status: 403,
      code: "forbidden",
    });
  }

  try {
    return await handler({ token: accessToken });
  } catch (error) {
    return toErrorResponse(error);
  }
}

/** Respuesta vacía con el status del API (202/204) y sin caché. */
export function emptyResponse(status: 202 | 204): Response {
  return new Response(null, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
