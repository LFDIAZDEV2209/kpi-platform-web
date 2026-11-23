# KPI Platform Web

Frontend de la Plataforma KPI de PeopleNet. **Next.js 16 (App Router)** con TypeScript estricto,
Tailwind CSS v4, shadcn/ui y un BFF propio para autenticación con cookies HttpOnly.

> Repositorio nuevo. Sustituye de forma incremental a `kpi-management-plataform` (Angular 18).
> El repo legacy permanece intacto durante la migración.

## Stack

- Next.js 16.4 (App Router, Turbopack, React Compiler) · React 19
- TypeScript 5 estricto · Tailwind CSS v4 · shadcn/ui (Radix)
- react-hook-form + Zod · `jose` · `next-themes` · `sonner`
- Vitest + Testing Library · Playwright

## Requisitos

- Node.js 24+
- API en `http://localhost:8080` (repo [`kpi-platform-api`](../kpi-platform-api)) para el flujo real.
  Los tests (unit y e2e) no lo necesitan.

## Quickstart

```bash
cp .env.example .env.local
npm install
npm run dev        # http://localhost:3000
```

Si falta o es inválida alguna variable, el servidor **no arranca** y muestra qué corregir
(`src/instrumentation.ts` → `src/lib/env.ts`). Si el API no responde, las pantallas cargan y los
formularios muestran "No pudimos conectar con el servidor".

## Variables de entorno

| Variable               | Obligatoria          | Ejemplo                 | Uso                                                                   |
| ---------------------- | -------------------- | ----------------------- | --------------------------------------------------------------------- |
| `API_URL`              | Sí                   | `http://localhost:8080` | Base del API. Solo servidor.                                          |
| `NEXT_PUBLIC_APP_NAME` | Sí                   | `KPI Platform`          | Nombre visible del producto.                                          |
| `SESSION_SECRET`       | Sí (≥ 32 caracteres) | —                       | Reservado para firmas locales del BFF. No se usa para el JWT del API. |

| `NEXT_PUBLIC_SESSION_IDLE_MINUTES` | No (30) | `30` | Cierre de sesión por inactividad. |
| `NEXT_PUBLIC_SESSION_WARN_MINUTES` | No (2) | `2` | Aviso previo al cierre (debe ser menor). |

`.env.local` está ignorado por git; `.env.example` es la plantilla versionada.

## Scripts

```bash
npm run dev          # desarrollo (http://localhost:3000)
npm run build        # build de producción
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # Vitest (unit + componentes)
npm run e2e          # Playwright: levanta mock del API (:4010) + next dev (:3100)
```

Primera vez con Playwright: `npx playwright install chromium`.

## Estructura

```
src/
  app/
    (auth)/            # login, request-access, forgot-password, reset-password
    (app)/             # shell autenticado: dashboard, settings/profile
    api/auth/*         # Route Handlers BFF (login, logout, refresh, session, access-requests,
                       #   forgot-password, reset-password, change-password)
  proxy.ts             # gate de sesión + refresh de cookies (Next.js 16)
  instrumentation.ts   # valida el entorno al arrancar
  components/
    ui/                # shadcn (generado)
    layout/            # sidebar, sheet móvil, topbar, menú de usuario, estados de error
    theme/             # ThemeProvider + toggle
  features/
    auth/              # schemas Zod, cliente BFF, mensajes es-MX, formularios
    dashboard/         # tarjetas KPI
  lib/
    api/               # apiFetch/apiSend + normalización ProblemDetails → ApiError
    auth/              # cookies, token (decode/exp), sesión, refresh deduplicado, redirect seguro
    bff/               # CSRF, validación de body y errores de Route Handlers
    env.ts             # entorno validado con Zod (server-only)
  types/api.ts         # contratos del API
tests/                 # Vitest
e2e/                   # Playwright (mock HTTP del API en e2e/mock-api + page.route para auth)
docs/                  # arquitectura, contrato BFF, ADRs, tareas
```

## Autenticación

El navegador nunca ve tokens. El BFF guarda `kpi_at` y `kpi_rt` en cookies `HttpOnly`, renueva
mediante rotación y protege `(app)/*` desde `proxy.ts` (y de nuevo en el layout del servidor).
Detalle en [`docs/auth-bff.md`](docs/auth-bff.md) y contrato del API en
[`../kpi-platform-api/docs/auth.md`](../kpi-platform-api/docs/auth.md).

## Área de administración

Disponible en `/admin` para cuentas con permisos de administración (el rol `Administrator` trae `*`).

| Pantalla | Ruta | Permiso |
|---|---|---|
| Usuarios: listado, filtros, alta, roles, activar/desactivar, restablecer contraseña | `/admin/users` | `users.read` (ver) · `users.write` (acciones) |
| Solicitudes de acceso: cola por estado, aprobar con roles (Employee por defecto), rechazar con motivo | `/admin/access-requests` | `users.write` |
| Importación CSV con progreso y errores descargables | `/admin/users/import` | `users.import` |
| Correos masivos (texto plano, por rol o hasta 1,000 personas) | `/admin/notifications` | `notifications.send` |

Plantilla de importación: [`public/templates/plantilla-usuarios.csv`](public/templates/plantilla-usuarios.csv)
(`email,first_name,last_name,role`; un rol por fila, vacío = `Employee`).

El grupo "Administración" del menú solo aparece con permisos. Cada sección exige el suyo
(`users.read`, `users.import`, `notifications.send`); sin ninguno, `/admin/*` muestra un 403.
Rutas BFF y reglas en [`docs/auth-bff.md`](docs/auth-bff.md#área-admin-apiadmin).

## Despliegue

- `Dockerfile` multi-stage con `output: "standalone"` de Next.js; runtime non-root en `node:24-alpine`.
- Health del contenedor: `/api/health` (no toca base de datos).
- CI en `.github/workflows/ci.yml` (lint, types, tests, build y e2e con Playwright).
- Arquitectura AWS objetivo y decisión CI/CD: [`../docs/AWS-DEPLOYMENT.md`](../docs/AWS-DEPLOYMENT.md).
- `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` y `deploymentId` son obligatorios con más de una tarea en ECS.

## Sesión

- Cierre por inactividad con aviso previo y coordinación entre pestañas.
- `/settings/sessions`: sesiones activas por dispositivo, revocar una o cerrar las demás.
- Sesión expirada o revocada: `/login?reason=expired` conservando la ruta de retorno.

## Documentación

- [`docs/architecture.md`](docs/architecture.md) — capas, render y decisiones.
- [`docs/auth-bff.md`](docs/auth-bff.md) — cookies, endpoints BFF, CSRF y errores.
- [`docs/adr/`](docs/adr) — decisiones de arquitectura.
- [`AGENTS.md`](AGENTS.md) — reglas para agentes de código.
