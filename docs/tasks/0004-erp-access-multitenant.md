# Tarea 0004 — Rediseño ERP, multi-tenant visible y solicitud de acceso

Eres el frontend. Lee `AGENTS.md`, `docs/architecture.md`, `docs/auth-bff.md` y el código. Base actual:
**155 tests unitarios + 18 e2e verdes**; admin, importación, bulk, sesiones e idle funcionando. No rompas nada.

## Skills obligatorias

`design-taste-frontend`, `frontend-design`, `impeccable` (local), `redesign-existing-projects`, `tailwind-design-system`,
`accessibility`, `modern-web-guidance`, `vercel-react-best-practices`, `vercel-composition-patterns`.
Aplica criterio, no copies literalmente.

## Norte visual (evoluciona lo actual, no lo reemplaces por genérico)

Referencias:
- Capturas legacy en `../login-top-final.png`, `../admin-kpis.png`, `../admin-documents.png`, `../admin-evaluations.png`.
- Ejemplos ERP enviados por el owner (COPP Adres): sidebar oscuro con riel de iconos, hero grande, tarjetas pastel,
  gradientes azul→teal, tipografía fuerte. **No copiar**: adaptar a PeopleNet.
- Fotos profesionales copiadas en `public/images/people/`: `login-hero.webp` (mujer en laptop, fondo azul),
  `team.jpg`, `reflection.jpg`, `wellbeing.jpg`. Usar con `next/image`, `sizes`, `priority` cuando corresponda.
- Assets de marca ya existentes en `public/brand` e `public/illustrations`.

Dirección:
- **Sidebar navy profundo con gradiente sutil** (PeopleNet), riel de iconos colapsable en desktop (persistido),
  item activo con gradiente azul→cian y acento amarillo; tarjeta de usuario/tenant al pie; en móvil sheet.
- Topbar blanca/traslúcida con breadcrumb, nombre del tenant, búsqueda de navegación (command palette simple,
  sin backend), tema y menú de usuario.
- Login: fondo `login-hero.webp` con overlay azul degradado; tarjeta blanca; marca PeopleNet; claim y acento amarillo.
  Móvil: imagen controlada + card; contraste AA.
- Dashboard: hero azul con `team.jpg` integrada con máscara/gradiente; KPI cards con tiles pastel (azul/verde/amarillo);
  panel de actividad con estado vacío animado (sin inventar métricas); quick actions.
- Admin: tablas con hover, sticky header, chips, skeletons; misma marca.
- Movimiento: transiciones de página suaves (CSS), hover/elevación, shimmer de skeletons, animación de barras decorativas,
  respeto estricto a `prefers-reduced-motion`. Sin librerías pesadas de animación.
- Dark mode completo; sin SVG a mano; iconos Lucide; imágenes PNG/WebP.

## Multi-tenant visible

El backend añadirá al JWT y a `/me`:
`tenantId: string`, `tenantName: string`.
- Extiende `Session`/`ApiUser`/schema; el sidebar muestra `tenantName` (p. ej. “PeopleNet”).
- No hay selector de tenant: el usuario pertenece a uno. Documenta que en SaaS el login resolverá por subdominio.
- Los fixtures de e2e (`tests/`) deben incluir tenant.

## Eliminar autoregistro + solicitud de acceso

Contrato backend:
```
POST /api/v1/auth/access-requests  (anónimo)
  { email, firstName, lastName, companyName?, message? } -> 202 { status: "received" }

GET  /api/v1/admin/access-requests?status=pending&page=1&pageSize=20   (users.write)
  -> { items: [{ id, email, firstName, lastName, companyName, message, status, createdAt, reviewedAt, reviewedBy }], page, pageSize, totalItems, totalPages }
POST /api/v1/admin/access-requests/{id}/approve  { roles?: string[] } -> 200 { userId }
POST /api/v1/admin/access-requests/{id}/reject   { reason?: string }  -> 204
```
- **Elimina** `/register` (página, formulario, BFF `POST /api/auth/register`, enlaces, tests). No debe quedar ningún
  flujo de creación de cuenta por el usuario.
- Login: enlace “¿No tienes acceso? Solicita acceso” → `/request-access`.
- `/request-access`: página pública con imagen `reflection.jpg`, formulario (email, nombre, apellido, empresa, mensaje),
  validación Zod, estados éxito/error, copy de ERP (“Tu cuenta la gestiona RRHH; solicita acceso si ya deberías tenerla”).
  BFF `POST /api/auth/access-requests` con CSRF/origen, sin sesión, reenvía al API.
- `/admin/access-requests`: cola con filtro por estado, tabla, detalle (mensaje/empresa), aprobar con selección de roles
  (default Employee) y rechazar con motivo. Badge de pendientes en el nav. BFF `GET/POST` con permiso `users.write`.
  Tras aprobar, toast + refresco; el usuario recibe invitación por correo.
- Textos claros: el ERP no permite autoregistro; los empleados se crean o aprueban por administración/RRHH.

## Tests y validación

- Actualiza fixtures/helper JWT con `tid/tname`; elimina tests de register; añade tests de request-access y cola admin.
- `npm run lint`, `typecheck`, `build`, `test`, `e2e` verdes en cada fase.
- Capturas 390/768/1440, claro/oscuro; teclado; foco visible.

## Restricciones

- Solo este repo. No toques `next.config.ts`, `Dockerfile`, `.dockerignore`, `.github/`, `.gitignore` (orquestador).
- No `git push`. Commits: `feat(ui): erp shell redesign with photos and motion`,
  `feat(auth): access request flow replacing self-registration`, `feat(admin): access request queue`.
- No cambies contratos admin/import/bulk/sesiones salvo lo indicado.
- Reporta pantallas, componentes, rutas BFF, tests, decisiones y riesgos.
