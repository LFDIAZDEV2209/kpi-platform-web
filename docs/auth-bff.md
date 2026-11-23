# Integración de autenticación — BFF

Contrato que implementa este repo contra `kpi-platform-api`. La fuente de verdad del API es
`../kpi-platform-api/docs/auth.md`.

## Cookies

| Cookie | Contenido | Vida | Flags |
|---|---|---|---|
| `kpi_at` | Access JWT | 15 min | `HttpOnly`, `SameSite=Lax`, `Secure` en prod, `Path=/` |
| `kpi_rt` | Refresh token opaco | 7 días | `HttpOnly`, `SameSite=Lax`, `Secure` en prod, `Path=/` |

- `Max-Age` alineado con la expiración real (`expiresIn` del API para el access).
- Al renovar, se reescriben **ambas** cookies (el refresh rota).
- Logout borra ambas con `Max-Age=0` y llama al API para revocar.

## Route Handlers

| Ruta | Método | Entrada | Salida |
|---|---|---|---|
| `/api/auth/login` | POST | `{ email, password }` | `200 { user }` · `401/403/423/429` ProblemDetails |
| `/api/auth/access-requests` | POST (anónimo, CSRF) | `{ email, firstName, lastName, companyName?, message? }` | `202 { status: "received" }` (no revela si el correo existe) |
| `/api/auth/logout` | POST | — | `204` |
| `/api/auth/refresh` | POST | — | `200 { user }` · `401` |
| `/api/auth/session` | GET | — | `200 { user }` · `401` |
| `/api/auth/forgot-password` | POST | `{ email }` | `202` |
| `/api/auth/reset-password` | POST | `{ email, token, newPassword }` | `204` |
| `/api/auth/change-password` | POST | `{ currentPassword, newPassword }` | `204` · `401` si el access expiró (el cliente renueva y reintenta una vez) |

Errores de los handlers: `{ title, status, code, errors? }`. Validación del body con Zod → `400`
con `code: "validation_error"` y `errors` por campo. Fallos de red/timeout del API → `503`/`504`
(`network_error`/`timeout`). `refresh` no borra cookies ante `5xx` (fallo transitorio).

Los handlers no contienen lógica de negocio: validan con Zod, llaman al API, mapean cookies y errores.

## Protección de rutas

- Públicas: `/`, `/login`, `/request-access`, `/forgot-password`, `/reset-password`, assets.
- **Sin autoregistro**: `/register` y `POST /api/auth/register` se eliminaron; `/register` redirige (308)
  a `/request-access`. Las cuentas las crea o aprueba administración/RRHH.
- Protegidas: todo `(app)/*` (`/dashboard`, `/settings/*`).
- `proxy.ts`:
  1. Lee `kpi_at`; si el JWT no expiró (margen 30 s) → continúa. En `/login`/`/request-access` → `/dashboard`.
  2. Si expiró y hay `kpi_rt` → `refreshSession()` (lib compartida con `/api/auth/refresh`, deduplicada),
     escribe las cookies nuevas en la respuesta y en la cabecera `Cookie` del request en curso.
  3. Si el API rechaza el refresh → borra cookies y redirige a `/login?next=<path>`. Si el API está
     caído (`5xx`) redirige sin borrar cookies para permitir reintento.
  4. Añade `x-kpi-pathname` al request para que `requireSession()` construya `?next=`.
- Tras login, redirigir a `next` validado (solo rutas internas que empiecen por `/` y no `//`).

## CSRF

- Cookies `SameSite=Lax` + validación de `Origin` en POST de Route Handlers.
- Helper `isSameOriginRequest` (`lib/bff/http.ts`): si hay `Sec-Fetch-Site` debe ser `same-origin`;
  si no, `Origin` debe coincidir con `Host`/`X-Forwarded-Host`. Sin ninguna de las dos → `403 csrf_rejected`.
- Excepción: `NODE_ENV=development` acepta `Origin` en localhost con otro puerto.
- No usar `GET` para mutaciones.

## Errores

Normalización en `lib/api/client.ts`:

```ts
type ApiProblem = {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  code?: string;
  errors?: Record<string, string[]>;
};
```

Se aceptan `code` en la raíz o en `extensions.code`; si falta o es desconocido se deriva del status.
Las claves de `errors` se normalizan a camelCase (`Email`/`$.email` → `email`).

Mapeo de `code` a mensajes es-MX en `features/auth/messages.ts`. Nunca mostrar `detail` crudo del backend.

## Sesiones e inactividad (tarea 0003)

| Ruta BFF | Método | API | Respuesta |
|---|---|---|---|
| `/api/auth/sessions` | GET | `GET /api/v1/auth/sessions` | `{ items: [{ id, createdAt, lastUsedAt, ipAddress, userAgent, current }] }` |
| `/api/auth/sessions` | DELETE | `DELETE /api/v1/auth/sessions` | `204` (cierra todas menos la actual) |
| `/api/auth/sessions/[id]` | DELETE | `DELETE /api/v1/auth/sessions/{id}` | `204` |

- Guardia `withSession` (`lib/bff/session-guard.ts`): CSRF en DELETE, access vigente, bearer al API.
  La página `/settings/sessions` lee en servidor con `authedGet`.
- **Refresh expirado**: si el API responde `401 session_expired` (o cualquier rechazo del refresh),
  `/api/auth/refresh` limpia cookies y responde `401 { code: "session_expired" | "unauthenticated" }`;
  `proxy.ts` limpia cookies y redirige a `/login?reason=expired&next=<ruta>` (las rutas `/api/*`
  reciben `401 session_expired`). `/login` es pública: no hay bucle.
- **Cliente**: `bffRequest(..., { retryOnUnauthorized: true })` renueva y reintenta una vez; si el
  refresh devuelve 401, `redirectToLogin("expired")` navega a login conservando `next` (una sola vez
  aunque fallen varias peticiones).
- **Inactividad** (`SessionActivityProvider` en `(app)/layout.tsx`, núcleo `IdleController`):
  `NEXT_PUBLIC_SESSION_IDLE_MINUTES` (30) y `NEXT_PUBLIC_SESSION_WARN_MINUTES` (2). Actividad real
  (pointer, teclado, rueda, touch, scroll, volver a la pestaña) con throttle de 5 s; aviso con cuenta
  regresiva (`POST /api/auth/refresh` para seguir); al vencer `POST /api/auth/logout` y
  `/login?reason=idle`. Pestañas coordinadas con `BroadcastChannel("kpi-session")`: `activity`,
  `refresh` (cierra el aviso en todas sin otro refresh), `logout` (las demás salen sin llamar al API).
  Pestaña oculta: sin timers; al volver se evalúa el tiempo transcurrido.
- `/login?reason=idle|expired|logout` muestra un aviso accesible (`role="status"`).

## Área admin (`/api/admin/*`)

Base del API: `{API_URL}/api/v1/admin`. Todas las rutas pasan por `withAdmin` (`lib/bff/admin.ts`):
CSRF en métodos mutantes → sesión vigente (`kpi_at`) → permiso (comodín `*` incluido) → bearer
reenviado desde la cookie. Sin sesión → `401 unauthenticated`; sin permiso → `403 forbidden`. El API
vuelve a autorizar cada llamada. Los ids de ruta se validan (`[A-Za-z0-9-]{1,64}`) antes de
interpolarlos en la URL del API.

| Ruta BFF | Método | Permiso | API | Respuesta |
|---|---|---|---|---|
| `/api/admin/users` | POST | `users.write` | `POST /users` | `201 { userId }` |
| `/api/admin/users/[id]/reset-password` | POST | `users.write` | `POST /users/{id}/reset-password` | `202` |
| `/api/admin/users/[id]/activate` | POST | `users.write` | `POST /users/{id}/activate` | `204` |
| `/api/admin/users/[id]/deactivate` | POST | `users.write` | `POST /users/{id}/deactivate` | `204` · `409 last_administrator` |
| `/api/admin/users/[id]/roles` | PUT | `users.write` | `PUT /users/{id}/roles` | `204` |
| `/api/admin/access-requests?status&page` | GET | `users.write` | `GET /access-requests` | `PagedResult<AccessRequest>` |
| `/api/admin/access-requests/[id]/approve` | POST `{ roles? }` | `users.write` | `POST /access-requests/{id}/approve` | `200 { userId }` (el API envía la invitación) |
| `/api/admin/access-requests/[id]/reject` | POST `{ reason? }` | `users.write` | `POST /access-requests/{id}/reject` | `204` |
| `/api/admin/users?search&page&pageSize` | GET | `users.read` | `GET /users?isActive=true` | `PagedResult<UserSummary>` (selector de destinatarios) |
| `/api/admin/users/import` | POST multipart `file` | `users.import` | `POST /users/import` | `202 { jobId }` · `400`/`413`/`415` |
| `/api/admin/users/import/[jobId]` | GET | `users.import` | `GET /users/import/{jobId}` | estado y contadores |
| `/api/admin/users/import/[jobId]/errors?page&pageSize` | GET | `users.import` | `GET .../errors` | `PagedResult<{ rowNumber, email, error }>` |
| `/api/admin/users/import/[jobId]/errors.csv` | GET | `users.import` | `GET .../errors.csv` | `text/csv` como descarga (stream) |
| `/api/admin/notifications/bulk` | POST | `notifications.send` | `POST /notifications/bulk` | `202 { batchId, queued }` |
| `/api/admin/notifications/bulk/[batchId]` | GET | `notifications.send` | `GET /notifications/bulk/{batchId}` | estado y contadores |

Reglas específicas:
- **Import**: CSV ≤ 5 MB (`Content-Length` se comprueba antes de leer el cuerpo) y extensión/MIME CSV
  (`text/csv`, `application/vnd.ms-excel`, `text/plain`). El BFF valida y reenvía el multipart al API
  con timeout de 30 s.
- **Correos**: solo texto plano. Asunto ≤ 150 y mensaje ≤ 5,000 caracteres; se rechaza cualquier
  etiqueta HTML. Destinatarios: `{ role }` **o** `{ userIds }` (1–1,000, deduplicados), nunca ambos.
  Sin adjuntos.
- **Polling**: el cliente consulta jobs/batches cada 2 s con TanStack Query y se detiene en estado
  terminal o en error (no reintenta 401/403/404). Los estados del batch no están en el contrato: se
  aceptan como string y uno desconocido se trata como "en curso".

Lecturas (`GET /users`, `GET /roles`) no pasan por el BFF: los Server Components llaman al API
directamente con el bearer de la cookie (`lib/admin/api.ts`). Un `401` a mitad de render envía a
`/login?next=`.

Guardas de UI: `hasPermission(session, perm)` (`lib/auth/permissions.ts`, puro) y
`requirePermission(perm)` (`lib/auth/guards.ts`, server-only, redirige a `/dashboard`).
`app/(app)/admin/layout.tsx` exige `users.read` y muestra un 403 accesible si falta.

## Testing

- Unit: `session.ts` (parseo de exp, refresh), `client.ts` (ProblemDetails), schemas.
- E2E (`e2e/auth.spec.ts`, sin backend: `page.route` sobre las rutas BFF + cookie `kpi_at` de prueba):
  login válido, login inválido, acceso sin sesión, invitado-solo con sesión, navegación por teclado del shell.
  Pendiente: logout e2e contra API real.
