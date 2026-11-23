export const DEFAULT_AUTHENTICATED_PATH = "/dashboard";

/**
 * Devuelve `next` solo si es una ruta interna segura; si no, la ruta por defecto.
 * Bloquea open redirects: `//evil.com`, `/\evil.com`, esquemas y caracteres de control.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || typeof next !== "string") return DEFAULT_AUTHENTICATED_PATH;
  if (
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\")
  ) {
    return DEFAULT_AUTHENTICATED_PATH;
  }
  // Caracteres de control o barras invertidas permiten trucos de normalización en navegadores.
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return DEFAULT_AUTHENTICATED_PATH;
  try {
    const url = new URL(next, "http://internal.invalid");
    if (url.origin !== "http://internal.invalid")
      return DEFAULT_AUTHENTICATED_PATH;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return DEFAULT_AUTHENTICATED_PATH;
  }
}

export function loginPathFor(pathWithSearch: string): string {
  const next = safeNextPath(pathWithSearch);
  return next === DEFAULT_AUTHENTICATED_PATH &&
    pathWithSearch !== DEFAULT_AUTHENTICATED_PATH
    ? "/login"
    : `/login?next=${encodeURIComponent(next)}`;
}
