import "server-only";

import { z } from "zod";

import { sessionConfigSchema } from "@/lib/session-config";

/**
 * Variables de entorno del servidor. Se validan una sola vez y se congelan.
 * `instrumentation.ts` fuerza la validación al arrancar el servidor para fallar rápido.
 */
const baseEnvSchema = z.object({
  API_URL: z.url({
    error: "API_URL debe ser una URL absoluta (p. ej. http://localhost:8080)",
  }),
  NEXT_PUBLIC_APP_NAME: z
    .string()
    .trim()
    .min(1, { error: "NEXT_PUBLIC_APP_NAME es obligatorio" }),
  SESSION_SECRET: z
    .string()
    .min(32, { error: "SESSION_SECRET debe tener al menos 32 caracteres" }),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
});

/** Base + política de sesión (opcional, con defaults; inválida = error al arrancar). */
const envSchema = baseEnvSchema.and(sessionConfigSchema);

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues
      .map(
        (issue) => `  - ${issue.path.join(".") || "(raíz)"}: ${issue.message}`,
      )
      .join("\n");
    throw new Error(
      `Configuración de entorno inválida. Revisa .env.local (ver .env.example):\n${details}`,
    );
  }
  return Object.freeze({
    ...result.data,
    API_URL: result.data.API_URL.replace(/\/+$/, ""),
  });
}

let cached: Env | undefined;

export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
