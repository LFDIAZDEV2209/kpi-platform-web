import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { z } from "zod";

import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { loginUrlFor } from "@/lib/auth/reasons";
import { safeNextPath } from "@/lib/auth/redirect";
import { PATHNAME_HEADER, getSessionTokens } from "@/lib/auth/session";

/**
 * Lectura autenticada desde Server Components: llama al API con el bearer de la cookie
 * (el navegador no interviene). `proxy.ts` ya renovó el token si había expirado. Un 401 a mitad
 * de render (sesión revocada o expirada) envía a `/login?reason=expired&next=<ruta>`; el resto de
 * errores sube al `error.tsx` del segmento.
 */
export async function authedGet<T>(
  path: string,
  schema: z.ZodType<T>,
): Promise<T> {
  const { accessToken } = await getSessionTokens();
  if (accessToken) {
    try {
      return await apiFetch(path, { token: accessToken, schema });
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
    }
  }
  const requested = (await headers()).get(PATHNAME_HEADER) ?? "/dashboard";
  redirect(loginUrlFor("expired", safeNextPath(requested)));
}
