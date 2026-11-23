import {
  API_ERROR_CODES,
  problemDetailsSchema,
  type ApiErrorCode,
} from "@/types/api";

/**
 * Error normalizado del API. `detail` se conserva solo para diagnóstico en servidor;
 * nunca debe enviarse al navegador ni mostrarse en UI.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly title: string;
  readonly detail: string | undefined;
  readonly fields: Record<string, string[]> | undefined;

  constructor(init: {
    status: number;
    code: ApiErrorCode;
    title: string;
    detail?: string;
    fields?: Record<string, string[]>;
  }) {
    super(`${init.status} ${init.code}: ${init.title}`);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.title = init.title;
    this.detail = init.detail;
    this.fields = init.fields;
  }
}

const KNOWN_CODES: ReadonlySet<string> = new Set(API_ERROR_CODES);

function isKnownCode(value: string | undefined): value is ApiErrorCode {
  return value !== undefined && KNOWN_CODES.has(value);
}

/** Código por defecto cuando el API no envía `code` o envía uno desconocido. */
function codeFromStatus(status: number): ApiErrorCode {
  switch (status) {
    case 400:
      return "validation_error";
    case 401:
      return "invalid_token";
    case 403:
      return "forbidden";
    case 404:
      return "not_found";
    case 423:
      return "account_locked";
    case 429:
      return "rate_limited";
    case 413:
      return "payload_too_large";
    case 415:
      return "unsupported_media_type";
    default:
      return "unknown_error";
  }
}

/** Convierte un cuerpo ProblemDetails (o cualquier cosa) en `ApiError`. */
export function toApiError(status: number, body: unknown): ApiError {
  const parsed = problemDetailsSchema.safeParse(body);
  if (!parsed.success) {
    return new ApiError({
      status,
      code: codeFromStatus(status),
      title: "Error del servidor",
    });
  }
  const problem = parsed.data;
  const rawCode = problem.code ?? problem.extensions?.code;
  // Normaliza claves de campo a camelCase (ASP.NET puede enviar "Email" o "$.email").
  const fields = problem.errors
    ? Object.fromEntries(
        Object.entries(problem.errors).map(([key, messages]) => {
          const clean = key.replace(/^\$\./, "");
          return [clean.charAt(0).toLowerCase() + clean.slice(1), messages];
        }),
      )
    : undefined;

  return new ApiError({
    status,
    code: isKnownCode(rawCode) ? rawCode : codeFromStatus(status),
    title: problem.title ?? "Error del servidor",
    detail: problem.detail,
    fields,
  });
}
