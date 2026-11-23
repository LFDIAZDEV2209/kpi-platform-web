/**
 * Se ejecuta una vez al iniciar cada instancia del servidor.
 * Valida el entorno para que una configuración incompleta falle al arrancar y no en la primera petición.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getEnv } = await import("@/lib/env");
    getEnv();
  }
}
