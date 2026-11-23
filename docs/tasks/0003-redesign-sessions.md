# Tarea 0003 — Rediseño PeopleNet + sesiones e inactividad (frontend)

Eres el ingeniero frontend. Lee `AGENTS.md`, `docs/architecture.md`, `docs/auth-bff.md` y revisa el código actual.
La base funciona: 115 tests unitarios y 14 e2e verdes. **No rompas** login, admin, importación ni correos.

## Skills obligatorias

Carga y aplica: `design-taste-frontend`, `frontend-design`, `impeccable`, `redesign-existing-projects`,
`accessibility`, `modern-web-guidance`, `vercel-react-best-practices`, `tailwind-design-system`.
Ya están copiadas en `.claude/skills/`. No inventes una estética genérica.

## Norte de diseño: PeopleNet, modernizado

Referencias reales (leer las imágenes, no copiarlas al repo):
- `../login-top-final.png` — login móvil legacy: azul profundo, acento amarillo, marca PeopleNet, hoja blanca.
- `../admin-kpis.png`, `../admin-documents.png`, `../admin-evaluations.png`, `../admin-org-chart.png` — superficies
  claras, tarjetas azul profundo, chips, tipografía grande, radios amplios.
- `../v3-org-expanded.png`, `../modal-sheet-bottom.png` para patrones de cards/modales.

Assets ya copiados:
- `public/brand/peoplenet-mark.png` (isotipo PeopleNet; usar con `next/image`, `alt`, prioridad en login).
- `public/illustrations/people-chain-orange.png` y `people-chain-white.png` (ilustraciones de marca; usar con
  moderación en empty states, nunca como fondo dominante).

Dirección (respétala):
- **Marca**: azul PeopleNet profundo (`#0B4DA2` aprox.), azul de acción más vivo, **amarillo `#F5C542`** como acento
  (no como color primario de botones), marfil/gris muy claro `#F6F8FC`, navy de texto `#0B1F44`.
- **Shell claro**: sidebar blanco/gris perla con item activo en azul (pill), topbar blanca, contenido aireado.
  Nada de admin genérico oscuro. El panel de login sí puede ser azul profundo con onda/acento amarillo.
- **Radios**: 14–20px en cards, 10–12px en inputs/botones. Sombras suaves, bordes 1px fríos.
- **Tipografía**: Geist; jerarquía fuerte (hero 32–40px desktop), tracking ajustado. Sin fuentes nuevas.
- **Login**: panel izquierdo azul con marca, claim (“Tu talento. Todo más fácil.” adaptado a KPIs) y 3 value props;
  derecha con formulario en card blanca. Móvil: marca compacta + card. Acento amarillo en detalles (línea, chip).
- **Dashboard**: hero card azul profundo con saludo y CTA, 4 tarjetas KPI (vacías, sin datos falsos), empty state
  con ilustración de marca y texto accionable.
- **Admin**: misma marca; tablas legibles, chips de estado, filtros y acciones consistentes. No recargar.
- **Dark mode**: navy profundo, tarjetas azul tinta, amarillo como acento; contraste AA. Mantener tokens, no hex sueltos.
- **Sin SVG a mano**: logo PNG + iconos Lucide. La regla ESLint ya lo bloquea.

## Fase 1 — Design system y pantallas (commit `feat(ui): peoplenet brand redesign`)

1. `globals.css`: tokens semánticos nuevos (light/dark), radios, sombras, foco, charts. Revisa contraste AA.
2. `BrandMark`: usar `peoplenet-mark.png` con `next/image`; variante compacta y sobre fondo azul (tile blanca o
   filtro CSS). Mantén el nombre accesible.
3. Rediseñar `(auth)/layout`, login, registro, forgot/reset: card, claim, banner de motivo
   (`?reason=idle|expired|logout`), estados de error accesibles. Mantén labels/roles actuales para no romper e2e.
4. Shell `(app)/layout`: sidebar/topbar claro, user menu, nav admin, theme toggle, skip link. Móvil con sheet.
5. Dashboard, perfil y pantallas admin con el nuevo lenguaje visual. No cambies la lógica ni el contrato.
6. Revisión 390/768/1440, claro/oscuro; foco visible; teclado; `prefers-reduced-motion`.

## Fase 2 — Sesión profesional (commit `feat(auth): idle timeout and session management`)

Contrato backend (ya implementado en paralelo; si aún no responde, programa contra este contrato):
```
GET    /api/v1/auth/sessions        → { items: [{ id, createdAt, lastUsedAt, ipAddress, userAgent, current }] }
DELETE /api/v1/auth/sessions/{id}   → 204
DELETE /api/v1/auth/sessions        → 204  (todas menos la actual)
```
Errores: `401 session_expired` cuando el refresh supera el idle/absoluto.

1. Env: `NEXT_PUBLIC_SESSION_IDLE_MINUTES=30`, `NEXT_PUBLIC_SESSION_WARN_MINUTES=2` (valida con Zod y defaults).
2. `SessionActivityProvider` (client) en `(app)/layout`:
   - reinicia temporizador con actividad real (pointer, teclado, scroll, visibility) con throttle ~5s;
   - aviso a los 28 min en `AlertDialog` con cuenta regresiva y “Seguir conectado” (llama `POST /api/auth/refresh`)
     / “Cerrar sesión”;
   - a los 30 min logout (`POST /api/auth/logout`) + redirect `/login?reason=idle`;
   - cross-tab con `BroadcastChannel("kpi-session")`: `activity`, `logout`, `refresh`; no dupliques refresh;
   - limpia listeners/timers; pausa el timer cuando la pestaña está oculta y evalúa al volver.
3. `proxy.ts`/BFF: si el refresh devuelve `session_expired`, limpiar cookies y redirigir a `/login?reason=expired`.
   Mantén la deduplicación existente y evita bucles.
4. `/settings/sessions`: lista de sesiones activas (dispositivo legible desde User-Agent, IP, última actividad,
   “Esta sesión”), revocar una y “cerrar las demás”; confirmación, toasts, estados vacío/error.
   BFF: `GET /api/auth/sessions`, `DELETE /api/auth/sessions/[id]`, `DELETE /api/auth/sessions` con CSRF y bearer.
   Enlace desde “Mi perfil”.
5. Manejo global de 401 en cliente: helper que redirige a login con `reason=expired` (sin perder el `next`).
6. Tests: hook de inactividad con fake timers, cross-tab, sesiones (render/acciones), e2e mockeado del aviso y
   de revocar sesión. Mantén los 14 e2e existentes verdes.

## Restricciones

- Solo este repo. No toques `next.config.ts`, `Dockerfile`, `.dockerignore`, `.github/`, `.gitignore` (orquestador).
- No `git push`. Un commit por fase.
- No cambies contratos de API ni lógica de admin/import/bulk; solo presentación y sesión.
- Sin `any`, sin `console.log`, sin SVG a mano, textos es-MX.
- `npm run lint`, `typecheck`, `build`, `test`, `e2e` verdes al cerrar cada fase.

## Reporte

Pantallas rediseñadas, tokens, rutas BFF nuevas, tests, capturas (si puedes generarlas), decisiones y riesgos.
