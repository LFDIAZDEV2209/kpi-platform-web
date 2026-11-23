import { z } from "zod";

/**
 * Política de inactividad (cliente y servidor). `NEXT_PUBLIC_*` se inlinea en build.
 * Defaults: 30 min de inactividad, aviso 2 min antes. Valores inválidos caen al default en
 * cliente; el servidor los rechaza al arrancar (`lib/env.ts`) para detectar la mala configuración.
 */
export const DEFAULT_IDLE_MINUTES = 30;
export const DEFAULT_WARN_MINUTES = 2;

const minutes = (max: number) => z.coerce.number().positive().max(max);

export const sessionConfigSchema = z
  .object({
    NEXT_PUBLIC_SESSION_IDLE_MINUTES: minutes(24 * 60).default(
      DEFAULT_IDLE_MINUTES,
    ),
    NEXT_PUBLIC_SESSION_WARN_MINUTES: minutes(60).default(DEFAULT_WARN_MINUTES),
  })
  .refine(
    (value) =>
      value.NEXT_PUBLIC_SESSION_WARN_MINUTES <
      value.NEXT_PUBLIC_SESSION_IDLE_MINUTES,
    {
      path: ["NEXT_PUBLIC_SESSION_WARN_MINUTES"],
      error: "El aviso debe ocurrir antes del cierre por inactividad",
    },
  );

export type SessionConfig = { idleMs: number; warnMs: number };

export function parseSessionConfig(
  source: Record<string, string | undefined>,
): SessionConfig {
  const parsed = sessionConfigSchema.safeParse({
    NEXT_PUBLIC_SESSION_IDLE_MINUTES:
      source.NEXT_PUBLIC_SESSION_IDLE_MINUTES || undefined,
    NEXT_PUBLIC_SESSION_WARN_MINUTES:
      source.NEXT_PUBLIC_SESSION_WARN_MINUTES || undefined,
  });
  const idle = parsed.success
    ? parsed.data.NEXT_PUBLIC_SESSION_IDLE_MINUTES
    : DEFAULT_IDLE_MINUTES;
  const warn = parsed.success
    ? parsed.data.NEXT_PUBLIC_SESSION_WARN_MINUTES
    : DEFAULT_WARN_MINUTES;
  return { idleMs: idle * 60_000, warnMs: warn * 60_000 };
}

/** Lectura explícita (el bundler solo inlinea accesos literales a `process.env.NEXT_PUBLIC_*`). */
export const SESSION_CONFIG: SessionConfig = parseSessionConfig({
  NEXT_PUBLIC_SESSION_IDLE_MINUTES:
    process.env.NEXT_PUBLIC_SESSION_IDLE_MINUTES,
  NEXT_PUBLIC_SESSION_WARN_MINUTES:
    process.env.NEXT_PUBLIC_SESSION_WARN_MINUTES,
});
