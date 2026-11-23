import { z } from "zod";

import type {
  AccessRequest,
  ChangePasswordRequest,
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordRequest,
} from "@/features/auth/schemas";
import { bffRequest, type BffResult } from "@/lib/bff/browser";
import { sessionUserSchema, type SessionUser } from "@/types/api";

export type { BffResult } from "@/lib/bff/browser";

/** Cliente de las rutas BFF de autenticación (navegador). */

const userEnvelope = z
  .object({ user: sessionUserSchema })
  .transform((value) => value.user);

export function login(input: LoginInput): Promise<BffResult<SessionUser>> {
  return bffRequest("/api/auth/login", { json: input, schema: userEnvelope });
}

/** Solicitud de acceso anónima: siempre 202 (no revela si el correo ya tiene cuenta). */
export function requestAccess(
  input: AccessRequest,
): Promise<BffResult<undefined>> {
  return bffRequest("/api/auth/access-requests", { json: input });
}

export function forgotPassword(
  input: ForgotPasswordInput,
): Promise<BffResult<undefined>> {
  return bffRequest("/api/auth/forgot-password", { json: input });
}

export function resetPassword(
  input: ResetPasswordRequest,
): Promise<BffResult<undefined>> {
  return bffRequest("/api/auth/reset-password", { json: input });
}

export function changePassword(
  input: ChangePasswordRequest,
): Promise<BffResult<undefined>> {
  return bffRequest("/api/auth/change-password", {
    json: input,
    retryOnUnauthorized: true,
  });
}

export function logout(): Promise<BffResult<undefined>> {
  return bffRequest("/api/auth/logout");
}
