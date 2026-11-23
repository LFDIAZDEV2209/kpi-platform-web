# Tarea 0002 — Área de administración, iconos y operaciones masivas (frontend)

Eres el ingeniero frontend de este repo. Lee `AGENTS.md`, `docs/architecture.md`, `docs/auth-bff.md` y el contrato
del API (`../kpi-platform-api/docs/auth.md` + esta tarea). La base de auth y el shell ya están verificados:
**no rompas login, refresh, proxy ni el design system**.

## Reglas

- Solo este repo. No toques otros repos, ni `next.config.ts`, `Dockerfile`, `.dockerignore`, `.github/`, `.gitignore`
  (los gestiona el orquestador).
- No `git push`. Un commit por fase.
- **Iconos: prohibido escribir `<svg>` a mano.** Usa exclusivamente `lucide-react` (ya instalado, default de shadcn).
  No instales una segunda librería de iconos sin ADR. Añade una regla ESLint que bloquee `JSXOpeningElement svg`
  en `src/` (excluye `src/components/ui/**`, que es código generado). Sustituye el isotipo inline de
  `src/components/layout/brand-mark.tsx` por un icono Lucide (p. ej. `ChartNoAxesCombined`) manteniendo el nombre
  y los tonos. Actualiza `AGENTS.md` con la regla.
- Textos en español (es-MX), accesibilidad WCAG 2.2 AA, mobile-first, dark mode, sin estética genérica.
- Next.js 16: `cookies()`/`params`/`searchParams` async; Server Components por defecto; `proxy.ts` ya existe.
- No dejes `any`, `console.log` ni TODOs.

## Contrato admin (fuente de verdad)

Base API: `http://localhost:8080/api/v1/admin`. Permisos: `users.read`, `users.write`, `users.import`,
`notifications.send`. `Administrator` tiene `*` (comodín).

| Método | Ruta | Permiso | Respuesta |
|---|---|---|---|
| GET | `/users?page&pageSize&search&role&isActive` | users.read | `PagedResult<UserSummary>` |
| GET | `/users/{id}` | users.read | `UserDetail` |
| POST | `/users` `{ email, firstName, lastName, roles[] }` | users.write | `201 { userId }` |
| POST | `/users/{id}/reset-password` | users.write | `202` |
| POST | `/users/{id}/activate` | users.write | `204` |
| POST | `/users/{id}/deactivate` | users.write | `204` |
| PUT | `/users/{id}/roles` `{ roles[] }` | users.write | `204` |
| GET | `/roles` | users.read | `[{ name, permissions[] }]` |
| POST | `/users/import` (multipart `file`) | users.import | `202 { jobId }` |
| GET | `/users/import/{jobId}` | users.import | `{ id, status, total, processed, succeeded, failed, createdAt, startedAt, finishedAt }` |
| GET | `/users/import/{jobId}/errors?page&pageSize` | users.import | `PagedResult<{ rowNumber, email, error }>` |
| GET | `/users/import/{jobId}/errors.csv` | users.import | `text/csv` |
| POST | `/notifications/bulk` `{ subject, message, recipients: { role?, userIds? } }` | notifications.send | `202 { batchId, queued }` |
| GET | `/notifications/bulk/{batchId}` | notifications.send | `{ id, subject, status, total, sent, failed, createdAt, finishedAt }` |

`UserSummary`: `id, email, firstName, lastName, roles[], isActive, emailConfirmed, lockoutEnd, createdAt`.
`PagedResult`: `items, page, pageSize, totalItems, totalPages`.
Errores ProblemDetails con `extensions.code` (`last_administrator`, `email_already_registered`, `validation_error`, ...).

## Fase 1 — Iconos, guardas y gestión de usuarios

1. Regla de iconos + reemplazo del `BrandMark` (sin SVG inline). Lint debe fallar si alguien añade `<svg>` en `src/`
   (fuera de `components/ui`).
2. Añade componentes shadcn necesarios: `table`, `dialog`, `alert-dialog`, `tabs`, `progress`, `select`, `textarea`.
   Usa `npx shadcn@latest add ...` (el paquete `shadcn` es devDependency y `globals.css` depende de él).
3. Guardas:
   - `src/lib/auth/permissions.ts`: `hasPermission(session, perm)` con comodín `*`; `requirePermission(perm)`
     server-only que redirige a `/dashboard` (o renderiza 403) si falta.
   - `src/app/(app)/admin/layout.tsx`: exige `users.read`; diseño de 403 accesible.
   - Navegación: grupo "Administración" solo visible con permiso (`Usuarios`, `Importar`, `Correos`).
4. `/admin/users` (RSC + `searchParams` async):
   - Filtros: búsqueda (debounce), rol, estado; paginación server-side; skeletons; empty state.
   - Tabla accesible (shadcn): Usuario (nombre + correo), Roles, Estado, Creado, Acciones.
   - Acciones por fila (dropdown + dialogs de confirmación): restablecer contraseña, desactivar/activar, editar roles.
   - "Nuevo usuario" (dialog): email, nombre, apellido, roles; validación Zod; toast; refresco.
   - Errores mapeados por `code` (`last_administrator`, `email_already_registered`).
5. BFF (Route Handlers, CSRF + sesión + permiso): `POST /api/admin/users`,
   `POST|PUT /api/admin/users/[id]/{reset-password,activate,deactivate,roles}`. Reenvía bearer desde cookies.
   Las lecturas pueden hacerse server-side directas contra el API con el bearer de la cookie.
6. Tests: `hasPermission` (comodín/roles), schemas, render de tabla/filtros, y e2e mockeado de listar + crear +
   reset (reutiliza el helper JWT de `tests/`).

Commit: `feat(admin): user management area and icon-only rule`

## Fase 2 — Importación CSV y correos masivos

1. `/admin/users/import`:
   - Dropzone + selector de archivo (CSV, máx. 5 MB), formato esperado visible y enlace a plantilla.
   - Submit multipart al BFF `POST /api/admin/users/import`; progreso con TanStack Query (`refetchInterval` 2s)
     contra `GET /api/admin/users/import/[jobId]`.
   - Estados: queued/processing/completed/completed_with_errors/failed; contadores; tabla de errores paginada;
     botón "Descargar errores CSV"; reintento/limpieza.
2. `/admin/notifications`:
   - Composer: destinatarios por rol o usuarios seleccionados (máx. 1,000), asunto y mensaje (texto plano,
     contador de caracteres), preview del correo, confirmación.
   - Envío → `POST /api/admin/notifications/bulk`; progreso con polling al batch; estados y contadores.
   - No permitas HTML ni adjuntos.
3. BFF: `POST /api/admin/users/import` (multipart), `GET /api/admin/users/import/[jobId]`,
   `GET /api/admin/users/import/[jobId]/errors`, `.../errors.csv`, `POST /api/admin/notifications/bulk`,
   `GET /api/admin/notifications/bulk/[batchId]`. CSRF, permiso y bearer obligatorios.
4. Tests: schemas de import/bulk, flujo de polling (fake timers), e2e mockeado de import con errores y bulk email.

Commit: `feat(admin): bulk user import and email campaigns UI`

## Cierre

1. `npm run lint`, `npm run typecheck`, `npm run build`, `npm test`, `npm run e2e` verdes.
2. Revisión visual: 390 / 768 / 1440 px, claro y oscuro; tablas usables en móvil; foco visible; sin SVG a mano.
3. Actualiza `README.md` (área admin, permisos) y `docs/auth-bff.md` (nuevas rutas BFF) y `AGENTS.md` (iconos).
4. Reporta pantallas, rutas BFF, tests, decisiones y riesgos. Sin `git push`.
