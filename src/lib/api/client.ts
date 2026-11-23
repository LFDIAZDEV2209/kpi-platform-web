import "server-only";

import type { z } from "zod";

import { getEnv } from "@/lib/env";
import { ApiError, toApiError } from "@/lib/api/errors";

export { ApiError } from "@/lib/api/errors";

const DEFAULT_TIMEOUT_MS = 10_000;

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiRequestOptions = {
  method?: HttpMethod;
  body?: unknown;
  /** Access token; se envía como `Authorization: Bearer`. Nunca se registra. */
  token?: string;
  /** Política de caché explícita. Por defecto `no-store` (datos por usuario). */
  cache?: RequestCache;
  timeoutMs?: number;
  /** Body multipart; excluyente con `body`. El boundary lo fija `fetch`. */
  form?: FormData;
  /** Cabecera `Accept` (p. ej. `text/csv`). Por defecto JSON/ProblemDetails. */
  accept?: string;
};

async function request(
  path: string,
  options: ApiRequestOptions,
): Promise<Response> {
  const {
    method = "GET",
    body,
    token,
    cache = "no-store",
    timeoutMs = DEFAULT_TIMEOUT_MS,
    form,
    accept = "application/json, application/problem+json",
  } = options;
  const headers = new Headers({ Accept: accept });
  if (body !== undefined && !form)
    headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${getEnv().API_URL}${path}`, {
      method,
      headers,
      body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
      cache,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const isTimeout =
      error instanceof DOMException && error.name === "TimeoutError";
    throw new ApiError({
      status: isTimeout ? 504 : 503,
      code: isTimeout ? "timeout" : "network_error",
      title: isTimeout
        ? "El servidor tardó demasiado en responder"
        : "Servidor no disponible",
    });
  }

  if (!response.ok) {
    throw toApiError(response.status, await readJson(response));
  }
  return response;
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    // Cuerpo no JSON (p. ej. HTML de un proxy intermedio): se trata como ausente.
    return undefined;
  }
}

/**
 * Llama al API y valida la respuesta con `schema`.
 * Lanza `ApiError` ante errores HTTP, de red, timeout o contrato inválido.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions & { schema: z.ZodType<T> },
): Promise<T> {
  const response = await request(path, options);
  const parsed = options.schema.safeParse(await readJson(response));
  if (!parsed.success) {
    throw new ApiError({
      status: 502,
      code: "unknown_error",
      title: "Respuesta inesperada del servidor",
    });
  }
  return parsed.data;
}

/** Igual que `apiFetch` para endpoints sin cuerpo de respuesta (`202`/`204`). */
export async function apiSend(
  path: string,
  options: ApiRequestOptions = {},
): Promise<void> {
  await request(path, { method: "POST", ...options });
}

/**
 * Devuelve la `Response` cruda (ya validado el status) para reenviar cuerpos no JSON,
 * como el CSV de errores de importación. El llamador decide cómo consumir el stream.
 */
export function apiRaw(
  path: string,
  options: ApiRequestOptions = {},
): Promise<Response> {
  return request(path, options);
}
