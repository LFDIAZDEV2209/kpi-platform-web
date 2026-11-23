import { NextResponse, type NextRequest } from "next/server";

import { ApiError } from "@/lib/api/errors";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearSessionCookies,
  writeSessionCookies,
} from "@/lib/auth/cookies";
import { refreshSession } from "@/lib/auth/refresh";
import { loginUrlFor } from "@/lib/auth/reasons";
import { loginPathFor, safeNextPath } from "@/lib/auth/redirect";
import { parseAccessToken } from "@/lib/auth/token";
import type { TokenResponse } from "@/types/api";

/** Debe coincidir con `PATHNAME_HEADER` de `lib/auth/session.ts` (no se importa: es server-only con next/headers). */
const PATHNAME_HEADER = "x-kpi-pathname";

const PUBLIC_PATHS: ReadonlySet<string> = new Set([
  "/",
  "/login",
  "/request-access",
  "/forgot-password",
  "/reset-password",
]);
/** Rutas solo para invitados: un usuario autenticado se envía al dashboard. */
const GUEST_ONLY_PATHS: ReadonlySet<string> = new Set([
  "/login",
  "/request-access",
]);

/**
 * Gate de sesión optimista. La autorización real ocurre en el API; aquí solo se decide
 * redirigir o renovar cookies antes de renderizar.
 *
 * Decisión: el refresh llama a `refreshSession()` (lib compartida con `/api/auth/refresh`)
 * en lugar de hacer un fetch HTTP al propio host: evita un salto de red extra y no confía en
 * la cabecera `Host` para construir URLs internas (riesgo de SSRF tras proxies mal configurados).
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Auth BFF y liveness (ALB/ECS) nunca pasan por el gate de sesión.
  // El autoregistro se eliminó: enlaces antiguos a /register llevan a la solicitud de acceso.
  if (pathname === "/register") {
    return NextResponse.redirect(new URL("/request-access", request.url), 308);
  }

  if (pathname.startsWith("/api/auth/") || pathname === "/api/health") {
    return NextResponse.next();
  }

  const session = parseAccessToken(request.cookies.get(ACCESS_COOKIE)?.value);
  const isPublic = PUBLIC_PATHS.has(pathname);
  const isGuestOnly = GUEST_ONLY_PATHS.has(pathname);

  if (session) {
    if (isGuestOnly) return redirectAfterLogin(request);
    return continueWith(request, pathname + search);
  }

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    if (isPublic) return continueWith(request, pathname + search);
    return denied(request, pathname + search, false);
  }

  // Páginas públicas que no son de invitado (landing, recuperación) no fuerzan refresh.
  if (isPublic && !isGuestOnly) return continueWith(request, pathname + search);

  let tokens: TokenResponse;
  try {
    tokens = await refreshSession(refreshToken);
  } catch (error) {
    // Si el API está caído no se borran cookies: el siguiente request podrá reintentar.
    const transient = error instanceof ApiError && error.status >= 500;
    if (!(error instanceof ApiError)) throw error;
    if (isPublic) {
      const response = continueWith(request, pathname + search);
      if (!transient) clearSessionCookies(response.cookies);
      return response;
    }
    return denied(request, pathname + search, !transient);
  }

  const response = isGuestOnly
    ? redirectAfterLogin(request)
    : continueWith(request, pathname + search, tokens);
  writeSessionCookies(response.cookies, tokens);
  return response;
}

/** Continúa el request propagando la ruta y, si hubo refresh, las cookies nuevas al render. */
function continueWith(
  request: NextRequest,
  pathWithSearch: string,
  tokens?: TokenResponse,
) {
  const headers = new Headers(request.headers);
  headers.set(PATHNAME_HEADER, pathWithSearch);
  if (tokens) {
    const jar = new Map(
      request.cookies.getAll().map((cookie) => [cookie.name, cookie.value]),
    );
    jar.set(ACCESS_COOKIE, tokens.accessToken);
    jar.set(REFRESH_COOKIE, tokens.refreshToken);
    headers.set(
      "cookie",
      Array.from(
        jar,
        ([name, value]) => `${name}=${encodeURIComponent(value)}`,
      ).join("; "),
    );
  }
  return NextResponse.next({ request: { headers } });
}

function redirectAfterLogin(request: NextRequest) {
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  return NextResponse.redirect(new URL(next, request.url));
}

/**
 * Sin sesión válida. `expired` = había refresh token pero el API lo rechazó (inactividad,
 * vida absoluta, revocado o reutilizado): se limpian cookies y se informa el motivo en login.
 * `/login` es público, así que la redirección no puede entrar en bucle.
 */
function denied(
  request: NextRequest,
  pathWithSearch: string,
  expired: boolean,
) {
  const isApi = request.nextUrl.pathname.startsWith("/api/");
  const response = isApi
    ? NextResponse.json(
        {
          title: expired ? "Tu sesión expiró" : "Sesión no válida",
          status: 401,
          code: expired ? "session_expired" : "unauthenticated",
        },
        { status: 401 },
      )
    : NextResponse.redirect(
        new URL(
          expired
            ? loginUrlFor("expired", safeNextPath(pathWithSearch))
            : loginPathFor(pathWithSearch),
          request.url,
        ),
      );
  if (expired) clearSessionCookies(response.cookies);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml|webmanifest|woff2?)$).*)",
  ],
};
