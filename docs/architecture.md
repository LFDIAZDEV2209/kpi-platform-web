# Arquitectura — KPI Platform Web

## Principios

1. **Server-first**: el render y la lectura de datos ocurren en el servidor. El cliente solo recibe HTML,
   estado mínimo y componentes interactivos concretos.
2. **El navegador nunca ve tokens**: la sesión vive en cookies HttpOnly gestionadas por el BFF.
3. **Contratos validados**: todo dato externo (env, API, formularios) pasa por Zod.
4. **UI como producto**: accesibilidad AA, estados de carga/error/vacío diseñados, sin deuda visual.

## Capas

```
┌─────────────────────────────────────────────┐
│ app/(app)/*  Server Components              │  layout, páginas, lectura de sesión
├─────────────────────────────────────────────┤
│ app/api/auth/*  Route Handlers (BFF)        │  login, refresh, logout, registro
├─────────────────────────────────────────────┤
│ lib/api/client.ts  ·  lib/auth/*            │  fetch tipado, cookies, refresh
├─────────────────────────────────────────────┤
│ features/*  ·  components/ui                │  formularios, tablas, shell
└─────────────────────────────────────────────┘
```

## Flujo de autenticación

```
Browser ──POST /api/auth/login──▶ Next Route Handler ──POST /api/v1/auth/login──▶ API
                                        │
                                        ├─ Set-Cookie kpi_at (15m, HttpOnly)
                                        └─ Set-Cookie kpi_rt (7d, HttpOnly, rotativo)

Browser ──GET /dashboard──▶ proxy.ts ──(kpi_at expirado)──▶ refresh ──▶ reescribe cookies
                                  └──(sin sesión)──▶ redirect /login?next=/dashboard
```

Decisiones:
- No se usa Auth.js: el backend ya es la autoridad y el BFF debe ser explícito y auditable.
- No se usa `localStorage` ni `sessionStorage`.
- El access token se decodifica localmente (`jose.decodeJwt`) solo para expiración y claims de UI;
  **no se verifica la firma** (el BFF no tiene la clave). La autorización real es del API en cada llamada.
- `proxy.ts` renueva llamando a `refreshSession()` (misma función que usa `POST /api/auth/refresh`)
  en vez de hacer un fetch HTTP a su propio host: evita un salto de red y no construye URLs a partir de
  la cabecera `Host`. Tras renovar, reescribe la cabecera `Cookie` del request para que el render
  del mismo request ya vea el token nuevo.
- El refresh se deduplica por refresh token (promesa compartida + resultado retenido 10 s) para que
  peticiones concurrentes (navegación + prefetch RSC) no disparen la detección de reutilización del
  API. Es memoria por instancia: con varias réplicas hace falta afinidad o ventana de gracia en el API.
- Defensa en profundidad: `(app)/layout.tsx` vuelve a exigir sesión (`requireSession`) aunque el
  proxy ya filtre. Server Functions futuras deben autenticarse por sí mismas.
- `lib/env.ts`, `lib/api/*`, `lib/auth/session|refresh` y `lib/bff/*` importan `server-only`.
  `lib/auth/token.ts`, `cookies.ts` y `redirect.ts` son puros y reutilizables en cliente/tests.

## Área admin

- Lecturas (`/admin/users`, roles) en Server Components directamente contra el API con el bearer
  de la cookie (`lib/admin/api.ts`); la tabla se transmite dentro de `<Suspense>` con skeleton.
- Mutaciones y datos vivos (polling de import/correos, búsqueda de destinatarios) vía BFF
  `/api/admin/*` (`withAdmin`: CSRF → sesión → permiso → bearer).
- TanStack Query solo dentro de `admin/layout.tsx` (`QueryProvider`).
- `jobId`/`batchId` en la URL (`?job=`, `?batch=`) para sobrevivir recargas.
- E2E: `e2e/mock-api/server.mjs` sustituye al API (las lecturas RSC no son interceptables con
  `page.route`); Playwright lo levanta en `:4010` y la app en `:3100`.

## Sesión e inactividad

- `features/session/idle-controller.ts`: lógica pura (sin React/DOM) con un solo `setTimeout`
  reprogramado al siguiente umbral; probada con fake timers y un bus en memoria.
- `SessionActivityProvider` solo conecta eventos del navegador, el canal entre pestañas y el
  `AlertDialog`. La navegación de salida es completa (`lib/navigation.ts`) para descartar estado.
- Lecturas autenticadas en servidor centralizadas en `lib/api/authed.ts` (401 → login con motivo).

## Multi-tenant

- La cuenta pertenece a **un** tenant. El JWT trae `tid`/`tname` (o `tenantId`/`tenantName`) y `/me`
  devuelve `tenantId`/`tenantName`; `parseAccessToken` los expone en `Session` (vacíos si aún no vienen).
- No hay selector de tenant. El nombre se muestra en el pie del riel lateral, en la topbar, en el menú
  de usuario, en el hero del dashboard y en "Mi perfil".
- SaaS: el login resolverá el tenant por subdominio (`<tenant>.peoplenet…`) en el API; el frontend no
  envía ni elige tenant. La autorización y el aislamiento de datos son responsabilidad del API.

## Shell ERP

- Riel navy (`bg-sidebar-surface`) colapsable a iconos; preferencia en la cookie `kpi_sidebar`
  (`lib/ui-preferences.ts`) para renderizar sin parpadeo. Ítem activo `bg-brand-gradient` + acento amarillo.
- Paleta de navegación (Ctrl/⌘ + K) sin backend: solo secciones permitidas.
- `(app)/template.tsx` aplica una entrada suave por navegación; skeletons con `animate-shimmer`;
  todo respeta `prefers-reduced-motion`.

## Render y datos

- Páginas protegidas: `(app)/layout.tsx` obtiene la sesión en servidor; si no hay, redirige.
- Listados/tablas: fetch en Server Component con `cache: "no-store"` para datos de usuario.
- Mutaciones: Server Actions o Route Handlers; tras éxito, `revalidatePath`/`router.refresh()`.
- TanStack Query solo para datos que cambian en el cliente (notificaciones, filtros en vivo).

## Estilos

- Tailwind v4 con tokens semánticos en `globals.css` (`--background`, `--foreground`, `--primary`, ...).
- shadcn/ui como base; los componentes generados se adaptan con variantes, no con overrides inline.
- Dark mode por clase (`next-themes`), persistido, sin flash (script inline en `<html>`).
- Dirección visual: papel cálido + tinta azul profunda, acento `--brand` verde azulado (foco, estado
  activo, señal), panel de marca `--panel-*` con retícula fina. Geist para texto, Geist Mono para
  etiquetas y cifras (`tabular-nums`).
- `turbopack.root` fijado en `next.config.ts` para no inferir la raíz desde lockfiles externos.
- Escala tipográfica y espaciado consistentes; sin valores mágicos repetidos.

## Manejo de errores

- Errores de API → `ApiError { status, code, title, detail, fields }` en `lib/api/errors.ts`.
  Los Route Handlers responden al navegador `{ title, status, code, errors? }` (nunca `detail`).
- Formularios → mensajes por campo (Zod + react-hook-form) y alerta general para errores de negocio.
- Errores inesperados → `error.tsx` por segmento con opción de reintentar.
- `not-found.tsx` y `loading.tsx` en cada segmento relevante.

## Testing

- Vitest + Testing Library para lógica de formularios y utilidades.
- Playwright para el flujo completo de auth (con API real o mock de Route Handlers).
- Los tests no dependen de datos de producción ni de orden de ejecución.

## Evolución

- Módulos de negocio nuevos: `app/(app)/<modulo>` + `features/<modulo>`.
- Si aparece un segundo consumidor (móvil), el API sigue siendo la fuente; el BFF solo sirve a la web.
- Internacionalización: pendiente de decisión (es-MX fijo por ahora).
