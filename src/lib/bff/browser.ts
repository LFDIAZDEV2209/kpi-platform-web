import type { z } from "zod";

import { redirectToLogin } from "@/lib/auth/client-session";
import { bffErrorSchema, type BffError } from "@/types/api";

/**
 * Cliente del BFF para el navegador (same-origin). Nunca maneja tokens: viajan en cookies
 * HttpOnly. Con `retryOnUnauthorized`, ante 401 renueva una vez vía `/api/auth/refresh` y reintenta.
 */

export type BffResult<T> =
  { ok: true; data: T } | { ok: false; error: BffError };

type Method = "GET" | "POST" | "PUT" | "DELETE";

type BaseOptions = {
  method?: Method;
  /** Body JSON. Excluyente con `form`. */
  json?: unknown;
  /** Body multipart (el navegador fija el boundary). */
  form?: FormData;
  retryOnUnauthorized?: boolean;
  signal?: AbortSignal;
};

const NETWORK_ERROR: BffError = {
  title: "Sin conexión",
  status: 0,
  code: "network_error",
};
const CONTRACT_ERROR: BffError = {
  title: "Respuesta inesperada",
  status: 0,
  code: "unknown_error",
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

function call(path: string, options: BaseOptions): Promise<Response> {
  const { method = "POST", json, form, signal } = options;
  return fetch(path, {
    method,
    credentials: "same-origin",
    headers:
      json === undefined ? undefined : { "Content-Type": "application/json" },
    body: form ?? (json === undefined ? undefined : JSON.stringify(json)),
    signal,
  });
}

export function bffRequest(
  path: string,
  options?: BaseOptions,
): Promise<BffResult<undefined>>;
export function bffRequest<T>(
  path: string,
  options: BaseOptions & { schema: z.ZodType<T> },
): Promise<BffResult<T>>;
export async function bffRequest<T>(
  path: string,
  options: BaseOptions & { schema?: z.ZodType<T> } = {},
): Promise<BffResult<T | undefined>> {
  let response: Response;
  try {
    response = await call(path, options);
    if (response.status === 401 && options.retryOnUnauthorized) {
      const refreshed = await call("/api/auth/refresh", {});
      if (!refreshed.ok) {
        const error = await toError(refreshed);
        // Refresh rechazado (expiró por inactividad/absoluto o fue revocado): login con motivo.
        if (refreshed.status === 401) redirectToLogin("expired");
        return { ok: false, error };
      }
      response = await call(path, options);
      if (response.status === 401) redirectToLogin("expired");
    }
  } catch (error) {
    // Cancelación explícita del llamador: se propaga para que TanStack Query la gestione.
    if (error instanceof DOMException && error.name === "AbortError")
      throw error;
    return { ok: false, error: NETWORK_ERROR };
  }

  if (!response.ok) return { ok: false, error: await toError(response) };
  if (!options.schema) return { ok: true, data: undefined };

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { ok: false, error: CONTRACT_ERROR };
  }
  const parsed = options.schema.safeParse(body);
  return parsed.success
    ? { ok: true, data: parsed.data }
    : { ok: false, error: CONTRACT_ERROR };
}

/** Error tipado para consumidores que trabajan con excepciones (TanStack Query). */
export class BffRequestError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(error: BffError) {
    super(error.title);
    this.name = "BffRequestError";
    this.code = error.code;
    this.status = error.status;
  }
}

export function unwrap<T>(result: BffResult<T>): T {
  if (!result.ok) throw new BffRequestError(result.error);
  return result.data;
}
