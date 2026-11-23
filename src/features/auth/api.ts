import { z } from "zod";

import type {
  ChangePasswordRequest,
  ForgotPasswordInput,
  LoginInput,
  RegisterRequest,
  ResetPasswordRequest,
} from "@/features/auth/schemas";
import {
  bffErrorSchema,
  sessionUserSchema,
  type BffError,
  type SessionUser,
} from "@/types/api";

/**
 * Cliente del BFF para el navegador (same-origin). Nunca maneja tokens: viajan en cookies
 * HttpOnly. Ante 401 en rutas con sesión, renueva una vez vía `/api/auth/refresh` y reintenta.
 */

export type BffResult<T> =
  { ok: true; data: T } | { ok: false; error: BffError };

const NETWORK_ERROR: BffError = {
  title: "Sin conexión",
  status: 0,
  code: "network_error",
};

async function toError(response: Response): Promise<BffError> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = undefined;
  }
  const parsed = bffErrorSchema.safeParse(body);
  return parsed.success
    ? parsed.data
    : { title: "Error", status: response.status, code: "unknown_error" };
}

async function post(path: string, body?: unknown): Promise<Response> {
  return fetch(path, {
    method: "POST",
    credentials: "same-origin",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function send<T>(
  path: string,
  body: unknown,
  parse: (response: Response) => Promise<T>,
  options: { retryOnUnauthorized?: boolean } = {},
): Promise<BffResult<T>> {
  try {
    let response = await post(path, body);
    if (response.status === 401 && options.retryOnUnauthorized) {
      const refreshed = await post("/api/auth/refresh");
      if (!refreshed.ok) return { ok: false, error: await toError(refreshed) };
      response = await post(path, body);
    }
    if (!response.ok) return { ok: false, error: await toError(response) };
    return { ok: true, data: await parse(response) };
  } catch {
    return { ok: false, error: NETWORK_ERROR };
  }
}

const noContent = async () => undefined;
const userEnvelope = z.object({ user: sessionUserSchema });

export function login(input: LoginInput): Promise<BffResult<SessionUser>> {
  return send("/api/auth/login", input, async (response) => {
    return userEnvelope.parse(await response.json()).user;
  });
}

export function register(
  input: RegisterRequest,
): Promise<BffResult<undefined>> {
  return send("/api/auth/register", input, noContent);
}

export function forgotPassword(
  input: ForgotPasswordInput,
): Promise<BffResult<undefined>> {
  return send("/api/auth/forgot-password", input, noContent);
}

export function resetPassword(
  input: ResetPasswordRequest,
): Promise<BffResult<undefined>> {
  return send("/api/auth/reset-password", input, noContent);
}

export function changePassword(
  input: ChangePasswordRequest,
): Promise<BffResult<undefined>> {
  return send("/api/auth/change-password", input, noContent, {
    retryOnUnauthorized: true,
  });
}

export function logout(): Promise<BffResult<undefined>> {
  return send("/api/auth/logout", undefined, noContent);
}
