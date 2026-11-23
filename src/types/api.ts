import { z } from "zod";

/**
 * Contratos del API de autenticación (`../kpi-platform-api/docs/auth.md`, v1).
 * Toda respuesta externa se valida con estos schemas antes de usarse.
 */

export const apiUserSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  firstName: z.string(),
  lastName: z.string(),
  roles: z.array(z.string()).default([]),
  permissions: z.array(z.string()).default([]),
  tenantId: z.string().optional(),
  tenantName: z.string().optional(),
});
export type ApiUser = z.infer<typeof apiUserSchema>;

/** Respuesta de `POST /login` y `POST /refresh`. */
export const tokenResponseSchema = z.object({
  accessToken: z.string().min(1),
  expiresIn: z.number().int().positive(),
  refreshToken: z.string().min(1),
  user: apiUserSchema,
});
export type TokenResponse = z.infer<typeof tokenResponseSchema>;

/** `POST /access-requests`: 202 sin revelar si el correo ya existe. */
export const accessRequestAcceptedSchema = z.object({
  status: z.literal("received"),
});

/** ProblemDetails (RFC 9457) con `extensions.code` aplanado o anidado. */
export const problemDetailsSchema = z
  .object({
    type: z.string().optional(),
    title: z.string().optional(),
    status: z.number().optional(),
    detail: z.string().optional(),
    code: z.string().optional(),
    extensions: z.object({ code: z.string().optional() }).loose().optional(),
    errors: z.record(z.string(), z.array(z.string())).optional(),
  })
  .loose();
export type ProblemDetails = z.infer<typeof problemDetailsSchema>;

/** Códigos de error estables del API (`extensions.code`) más los propios del BFF. */
export const API_ERROR_CODES = [
  "validation_error",
  "invalid_credentials",
  "invalid_token",
  "refresh_reuse_detected",
  "session_expired",
  "email_not_confirmed",
  "forbidden",
  "not_found",
  "email_already_registered",
  "account_locked",
  "rate_limited",
  "last_administrator",
  "payload_too_large",
  "unsupported_media_type",
  "csrf_rejected",
  "network_error",
  "timeout",
  "unauthenticated",
  "unknown_error",
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

/** Forma de error que el BFF devuelve al navegador. Nunca incluye `detail` crudo. */
export const bffErrorSchema = z.object({
  title: z.string(),
  status: z.number(),
  code: z.string(),
  errors: z.record(z.string(), z.array(z.string())).optional(),
});
export type BffError = z.infer<typeof bffErrorSchema>;

/** Usuario que el BFF expone al navegador. */
export const sessionUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
  tenantId: z.string().optional(),
  tenantName: z.string().optional(),
});
export type SessionUser = z.infer<typeof sessionUserSchema>;
