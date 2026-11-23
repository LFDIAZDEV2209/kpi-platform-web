# ADR 0001 — BFF propio con cookies HttpOnly en lugar de Auth.js

- Estado: aceptado
- Fecha: 2026-11-23

## Contexto

El backend (`kpi-platform-api`) es la autoridad de identidad: emite JWT de acceso y refresh tokens
rotativos. El frontend necesita SSR, protección de rutas y cero exposición de tokens al navegador.
Las opciones eran Auth.js con un provider custom, una SPA con tokens en memoria, o un BFF explícito.

## Decisión

Implementar un **BFF propio** con Route Handlers de Next.js:

- `POST /api/auth/login` llama al API y guarda `kpi_at`/`kpi_rt` en cookies `HttpOnly`, `SameSite=Lax`.
- `proxy.ts` (Next.js 16) protege rutas y renueva tokens rotando cookies.
- El cliente solo habla con el BFF; nunca ve un token.
- CSRF por `SameSite` + validación de `Origin` en mutaciones.

## Consecuencias

- Control total del flujo, auditable y sin dependencias de un framework de auth.
- Hay que mantener el código de sesión/refresh (≈300 líneas) y sus tests.
- Si mañana se añade OAuth (Microsoft/Google), se implementa como endpoints adicionales del BFF.
- No se usa `localStorage` en ningún caso.
