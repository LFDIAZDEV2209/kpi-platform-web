import { decodeJwt } from "jose";
import { z } from "zod";

/**
 * Lectura local del access token. Solo se decodifica y se comprueba expiración:
 * el BFF no tiene la clave de firma; la autorización real la hace el API en cada llamada.
 * Puro y sin dependencias de Next para usarse en `proxy.ts`, Server Components y tests.
 */

export type Session = {
  userId: string;
  email: string;
  name: string;
  roles: string[];
  permissions: string[];
  /** Organización (tenant) a la que pertenece la cuenta. Vacío si el token aún no lo incluye. */
  tenantId: string;
  tenantName: string;
  /** Expiración del access token (epoch ms). */
  expiresAt: number;
};

/** ASP.NET emite claims multivalor como string si hay un solo valor. */
const stringOrArray = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((value) =>
    value === undefined ? [] : Array.isArray(value) ? value : [value],
  );

const claimsSchema = z.object({
  sub: z.string().min(1),
  email: z.string().default(""),
  name: z.string().default(""),
  role: stringOrArray,
  perm: stringOrArray,
  // Tenant: claim corto (`tid`/`tname`) o largo (`tenantId`/`tenantName`), según emita el API.
  tid: z.string().optional(),
  tname: z.string().optional(),
  tenantId: z.string().optional(),
  tenantName: z.string().optional(),
  exp: z.number().int().positive(),
});

/** Margen para no usar un token que expira mientras viaja al API. */
export const EXPIRY_SKEW_MS = 30_000;

export function parseAccessToken(
  token: string | undefined,
  now: number = Date.now(),
): Session | null {
  if (!token) return null;
  let payload: unknown;
  try {
    payload = decodeJwt(token);
  } catch {
    return null;
  }
  const claims = claimsSchema.safeParse(payload);
  if (!claims.success) return null;

  const expiresAt = claims.data.exp * 1000;
  if (expiresAt - EXPIRY_SKEW_MS <= now) return null;

  return {
    userId: claims.data.sub,
    email: claims.data.email,
    name: claims.data.name,
    roles: claims.data.role,
    permissions: claims.data.perm,
    tenantId: claims.data.tid ?? claims.data.tenantId ?? "",
    tenantName: (claims.data.tname ?? claims.data.tenantName ?? "").trim(),
    expiresAt,
  };
}
