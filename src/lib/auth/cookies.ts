/**
 * Cookies de sesión del BFF. Sin dependencias de `next/headers` para poder usarse
 * tanto en Route Handlers (`cookies()`) como en `proxy.ts` (`NextResponse.cookies`).
 */

export const ACCESS_COOKIE = "kpi_at";
export const REFRESH_COOKIE = "kpi_rt";

const REFRESH_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type SessionCookieOptions = {
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: "/";
  maxAge: number;
};

/** Superficie mínima común a `cookies()` y `NextResponse.cookies`. */
export type CookieWriter = {
  set(name: string, value: string, options: SessionCookieOptions): unknown;
};

export function cookieOptions(maxAge: number): SessionCookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export type SessionTokens = {
  accessToken: string;
  /** Segundos de vida del access token, según el API. */
  expiresIn: number;
  refreshToken: string;
};

export function writeSessionCookies(
  store: CookieWriter,
  tokens: SessionTokens,
): void {
  store.set(ACCESS_COOKIE, tokens.accessToken, cookieOptions(tokens.expiresIn));
  store.set(
    REFRESH_COOKIE,
    tokens.refreshToken,
    cookieOptions(REFRESH_MAX_AGE_SECONDS),
  );
}

export function clearSessionCookies(store: CookieWriter): void {
  store.set(ACCESS_COOKIE, "", cookieOptions(0));
  store.set(REFRESH_COOKIE, "", cookieOptions(0));
}
