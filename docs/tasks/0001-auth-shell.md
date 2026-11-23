# Tarea 0001 — Auth BFF + app shell (frontend)

Eres el ingeniero frontend de este repo. Lee primero `AGENTS.md`, `docs/architecture.md`, `docs/auth-bff.md`
y el contrato del API en `../kpi-platform-api/docs/auth.md` (solo lectura).
El proyecto Next.js 16.4 ya está creado con TypeScript estricto, Tailwind v4, shadcn/ui, React Compiler y
dependencias instaladas (zod, react-hook-form, @tanstack/react-query, jose, next-themes, sonner, lucide-react,
vitest, testing-library, playwright). Tu trabajo: construir la base de autenticación y el shell de la app con
calidad de producción. **No hay lógica de negocio todavía.**

## Reglas

- Solo trabaja dentro de este repo. No toques `../kpi-management-plataform/`, `../kpis-ms/` ni otros repos.
- No `git push`. Un commit al final.
- Next.js 16: `src/proxy.ts` (no middleware.ts), `cookies()`/`params`/`searchParams` async, Server Components por defecto.
  Consulta `node_modules/next/dist/docs/` antes de usar APIs nuevas.
- No instales librerías de UI alternativas. No cambies `next.config.ts` (React Compiler activo, Cache Components off).
- UI en español (es-MX), profesional. Carga y aplica la skill `frontend-design` y `accessibility`.
- No dejes `any`, `console.log`, ni TODOs.

## 1. Configuración de entorno y calidad

- `src/lib/env.ts`: validación con Zod de `API_URL`, `NEXT_PUBLIC_APP_NAME`, `SESSION_SECRET` (server-only).
  Fallar al arrancar con mensaje claro si falta algo.
- `vitest.config.ts` (entorno jsdom, alias `@`, setup `tests/setup.ts` con jest-dom).
- `playwright.config.ts` (chromium, baseURL `http://localhost:3000`, webServer `npm run dev` reutilizable).
- `.env.local` desde `.env.example` (no commitear `.env.local`).

## 2. Cliente API y sesión

- `src/lib/api/client.ts`: `apiFetch<T>(path, { method, body, token, cache })` contra `env.API_URL`.
  - Timeout con `AbortSignal.timeout(10_000)`.
  - Normaliza ProblemDetails a `ApiError { status, code, title, detail, fields }`.
  - No loguea tokens ni bodies sensibles.
- `src/lib/auth/cookies.ts`: nombres `kpi_at`/`kpi_rt`, opciones de cookie (HttpOnly, SameSite=Lax, Secure en prod,
    Path=/, maxAge desde `expiresIn` o 7 días).
- `src/lib/auth/session.ts`: `getSession()` (lee `kpi_at`, verifica expiración con `jose`, devuelve
  `{ userId, email, name, roles, permissions, expiresAt } | null`), `requireSession()` (redirect a `/login?next=`),
  `refreshSession()` (POST al API `/auth/refresh` con `kpi_rt`, devuelve tokens y usuario), `clearSession()`.
- Tipos en `src/types/api.ts` alineados con el contrato.

## 3. Route Handlers BFF (`src/app/api/auth/*/route.ts`)

Implementa: `login`, `register`, `logout`, `refresh`, `session`, `forgot-password`, `reset-password`.
- Validación Zod del body; errores 400 con `{ title, errors }`.
- `login`: llama al API, set-cookie `kpi_at` y `kpi_rt`, responde `{ user }`. No devuelve tokens al navegador.
- `refresh`: usa `kpi_rt`, rota ambos tokens, responde `{ user }`; si falla, limpia cookies y 401.
- `logout`: llama `POST /logout` con bearer + refresh (best effort) y limpia cookies.
- Verificación CSRF: en métodos mutantes, comprobar `Origin`/`Sec-Fetch-Site` contra el host (helper compartido).
- Los handlers no duplican lógica: usan `lib/api` y `lib/auth`.

## 4. Proxy (`src/proxy.ts`)

- Matcher: todo excepto `_next/static`, `_next/image`, `favicon.ico`, assets.
- Rutas públicas: `/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/api/auth/*`.
- Si hay `kpi_at` válido → continuar. Si no, pero hay `kpi_rt` → refrescar vía `POST /api/auth/refresh` del mismo host
  y copiar `Set-Cookie` a la respuesta; si falla → limpiar y redirigir a `/login?next=<ruta>`.
- Si usuario autenticado entra a `/login` o `/register` → redirigir a `/dashboard`.
- Validar `next` al volver del login: solo rutas internas (`/` y no `//`).

## 5. Páginas y UI

- `src/app/layout.tsx`: fuente Geist, metadata es-MX, `ThemeProvider` (next-themes, `attribute="class"`),
  `Toaster` (sonner), `TooltipProvider`. Sin flash de tema.
- `src/app/page.tsx`: landing mínima de producto (marca KPI Platform) con CTA a login; si hay sesión → `/dashboard`.
- `(auth)/layout.tsx`: layout de autenticación de dos paneles en desktop (panel de marca con propuesta de valor y
  detalles visuales sobrios; formulario a la derecha), una columna en móvil. Fondo y tipografía cuidados, sin gradientes genéricos.
- `login/page.tsx`: formulario email/password con react-hook-form + Zod, mostrar/ocultar password, errores por campo,
  error general mapeado por `code`, estado loading, enlaces a registro y recuperación, redirect a `next`.
- `register/page.tsx`: nombre, apellido, email, password, confirmación, aceptación de términos; tras éxito, mensaje
  "revisa tu correo" (no autologueo).
- `forgot-password/page.tsx` y `reset-password/page.tsx` (token por query string), mensajes claros.
- `(app)/layout.tsx`: shell con sidebar (desktop) + sheet (móvil), topbar con breadcrumb/título, menú de usuario
  (avatar, email, logout), navegación: Dashboard, (placeholders deshabilitados con badge "Próximamente").
- `(app)/dashboard/page.tsx`: bienvenida con nombre, 3-4 tarjetas KPI de ejemplo con skeleton, y empty state
  "Aún no hay datos" — sin inventar métricas reales.
- `(app)/settings/profile/page.tsx`: datos del usuario desde sesión + formulario de cambio de password (llama al BFF;
  añade el handler `/api/auth/change-password` si falta) con feedback.
- `error.tsx`, `not-found.tsx`, `loading.tsx` por segmento relevante.
- Componentes de formulario accesibles: label real, `aria-describedby` para errores, focus visible, `aria-invalid`.
- No dupliques componentes: crea `features/auth/components/*` y reutiliza `components/ui/*`.

## 6. Tests

- Vitest: `lib/auth/session` (expiración/parseo), `lib/api/client` (ProblemDetails), schemas de login/registro,
  y un test de render del formulario de login (label, error, submit).
- Playwright: un spec `e2e/auth.spec.ts` que mockea las rutas del API con `page.route` (sin backend):
  login exitoso redirige a `/dashboard`, credenciales inválidas muestran error, `/dashboard` sin sesión redirige a `/login`.
- `npm test` y `npm run build` deben pasar.

## 7. Cierre

1. `npm run lint`, `npm run typecheck`, `npm run build`, `npm test` verdes.
2. Revisión de accesibilidad: navegación por teclado en login y shell; sin violaciones obvious de contraste/labels.
3. Actualizar `README.md` con quickstart, variables y comandos; `docs/architecture.md` si cambió algo.
4. `git add -A && git commit -m "feat(auth): BFF session handling, auth pages and app shell"`.

Trabaja de forma autónoma. Si el backend no está disponible, implementa contra el contrato y usa mocks en tests.
No esperes confirmación.
