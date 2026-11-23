import "server-only";

import { NextResponse } from "next/server";
import type { z } from "zod";

import { ApiError } from "@/lib/api/errors";
import type { ApiUser, BffError, SessionUser } from "@/types/api";

/**
 * Utilidades compartidas por los Route Handlers del BFF: CSRF, validación de body y
 * serialización de errores. Los handlers solo orquestan; la lógica vive aquí y en `lib/auth`.
 */

const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Comprueba que una petición mutante viene del mismo origen.
 * 1) `Sec-Fetch-Site` (no falsificable desde un navegador) debe ser `same-origin`.
 * 2) Si falta, `Origin` debe coincidir con el host de la app.
 * Sin ninguna de las dos cabeceras se rechaza: el BFF solo sirve a la web.
 */
export function isSameOriginRequest(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite === "same-origin";

  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    const originUrl = new URL(origin);
    if (host && originUrl.host === host) return true;
    return (
      process.env.NODE_ENV === "development" &&
      LOCAL_HOSTNAMES.has(originUrl.hostname)
    );
  } catch {
    return false;
  }
}

export function errorResponse(
  error: BffError,
  init?: ResponseInit,
): NextResponse<BffError> {
  return NextResponse.json(error, { status: error.status, ...init });
}

export function csrfRejected(): NextResponse<BffError> {
  return errorResponse({
    title: "Origen no permitido",
    status: 403,
    code: "csrf_rejected",
  });
}

export function unauthenticated(): NextResponse<BffError> {
  return errorResponse({
    title: "Sesión no válida",
    status: 401,
    code: "unauthenticated",
  });
}

export function invalidUserId(): NextResponse<BffError> {
  return errorResponse({
    title: "Identificador inválido",
    status: 400,
    code: "validation_error",
  });
}

/** Mapea cualquier error a la respuesta pública. Nunca expone `detail` ni trazas. */
export function toErrorResponse(error: unknown): NextResponse<BffError> {
  if (error instanceof ApiError) {
    return errorResponse({
      title: error.title,
      status: error.status,
      code: error.code,
      ...(error.fields ? { errors: error.fields } : {}),
    });
  }
  // Error de programación: se propaga a los logs de Next con su traza; al cliente, genérico.
  throw error;
}

type ParseResult<T> =
  { ok: true; data: T } | { ok: false; response: NextResponse<BffError> };

/** Lee y valida el body JSON. Devuelve 400 `{ title, errors }` si no cumple el schema. */
export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<ParseResult<T>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return {
      ok: false,
      response: errorResponse({
        title: "Cuerpo JSON inválido",
        status: 400,
        code: "validation_error",
      }),
    };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "_";
      (errors[key] ??= []).push(issue.message);
    }
    return {
      ok: false,
      response: errorResponse({
        title: "Datos inválidos",
        status: 400,
        code: "validation_error",
        errors,
      }),
    };
  }
  return { ok: true, data: parsed.data };
}

export function toSessionUser(user: ApiUser): SessionUser {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    roles: user.roles,
    permissions: user.permissions,
    ...(user.tenantId ? { tenantId: user.tenantId } : {}),
    ...(user.tenantName ? { tenantName: user.tenantName } : {}),
  };
}

/** Respuestas con sesión nunca deben cachearse en intermediarios. */
export const NO_STORE = { "Cache-Control": "no-store" } as const;
