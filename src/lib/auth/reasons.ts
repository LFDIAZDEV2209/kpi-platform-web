import { z } from "zod";

/** Motivo por el que una sesión terminó; viaja en `/login?reason=`. */
export const SESSION_END_REASONS = ["idle", "expired", "logout"] as const;
export type SessionEndReason = (typeof SESSION_END_REASONS)[number];

export const sessionEndReasonSchema = z.enum(SESSION_END_REASONS);

export function parseSessionEndReason(
  value: string | undefined,
): SessionEndReason | null {
  const parsed = sessionEndReasonSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export const SESSION_END_MESSAGES: Record<
  SessionEndReason,
  { tone: "info" | "success"; title: string; body: string }
> = {
  idle: {
    tone: "info",
    title: "Cerramos tu sesión por inactividad",
    body: "Por seguridad, la sesión se cierra tras un periodo sin actividad. Inicia sesión para continuar.",
  },
  expired: {
    tone: "info",
    title: "Tu sesión expiró",
    body: "Inicia sesión de nuevo para continuar donde te quedaste.",
  },
  logout: {
    tone: "success",
    title: "Cerraste sesión",
    body: "Tu sesión se cerró correctamente en este dispositivo.",
  },
};

/**
 * Construye la URL de login con motivo y ruta de retorno (validada después por `safeNextPath`).
 * `next` se omite para `logout`: tras cerrar sesión no se vuelve automáticamente a la ruta previa.
 */
export function loginUrlFor(reason: SessionEndReason, next?: string): string {
  const params = new URLSearchParams({ reason });
  if (
    next &&
    reason !== "logout" &&
    next.startsWith("/") &&
    !next.startsWith("//")
  ) {
    params.set("next", next);
  }
  return `/login?${params.toString()}`;
}
