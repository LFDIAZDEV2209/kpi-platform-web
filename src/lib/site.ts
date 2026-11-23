/**
 * Datos públicos del sitio. `NEXT_PUBLIC_*` se inlinea en build y es seguro en cliente.
 * La validación estricta (obligatoria) ocurre en `lib/env.ts` al arrancar el servidor.
 */
export const APP_NAME =
  process.env.NEXT_PUBLIC_APP_NAME?.trim() || "KPI Platform";
