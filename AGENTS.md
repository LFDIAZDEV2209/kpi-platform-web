# AGENTS.md — kpi-platform-web

Frontend de la **Plataforma KPI (PeopleNet)**. Repositorio nuevo; reemplaza progresivamente a
`kpi-management-plataform` (Angular 18). El repo legacy **no se toca** desde aquí.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Stack (nov 2026)

| Área            | Tecnología                                                                   |
| --------------- | ---------------------------------------------------------------------------- |
| Framework       | Next.js 16.4 (App Router, Turbopack, React Compiler)                         |
| UI              | React 19.3, TypeScript 5 estricto, Tailwind CSS v4, shadcn/ui (Radix)        |
| Estado servidor | TanStack Query v5 (solo cliente); Server Components para lectura inicial     |
| Formularios     | react-hook-form + Zod                                                        |
| Auth            | BFF propio con Route Handlers + cookies HttpOnly (`jose` para verificar JWT) |
| Tests           | Vitest + Testing Library (unit) · Playwright (e2e)                           |
| Calidad         | ESLint 9 flat config, Prettier, `tsc --noEmit`                               |

## Reglas de Next.js 16 (críticas)

- El middleware se llama **`src/proxy.ts`** y exporta `proxy()` (no `middleware.ts`).
- `cookies()`, `headers()`, `params` y `searchParams` son **async**: siempre `await`.
- Server Components por defecto. `"use client"` solo para estado, efectos, eventos o APIs del navegador.
- Datos: fetch en Server Components o Route Handlers. Nunca llamar al API desde el cliente con tokens.
- Cache: usar `fetch` con `cache`/`revalidate` explícitos. No confiar en caching implícito.
- Antes de escribir código de una API nueva, leer `node_modules/next/dist/docs/`.

## Estructura

```
src/
  app/
    (auth)/login|request-access|forgot-password|reset-password/page.tsx
    (app)/dashboard/page.tsx, (app)/settings/profile/page.tsx
    api/auth/{login,logout,refresh,access-requests,forgot-password,reset-password,sessions}/route.ts
    layout.tsx, page.tsx, globals.css
  proxy.ts                        # gate de sesión + refresh de cookies
  components/
    ui/                           # shadcn (generado; personalizar con tokens, no inline styles)
    layout/                       # app shell: sidebar, topbar, user menu
    theme/                        # theme provider/toggle
  features/
    auth/{components,hooks,schemas,api}.ts
  lib/
    api/client.ts                 # fetch tipado al backend + ProblemDetails
    auth/{cookies,session,refresh}.ts
    env.ts                        # validación de env con Zod
  types/api.ts                    # contratos del API (alineados con docs del backend)
tests/                            # Vitest
e2e/                              # Playwright
docs/
  architecture.md
  auth-bff.md                     # contrato BFF y cookies
```

Alias: `@/*` → `src/*`. Imports absolutos siempre que crucen carpetas.

## Autenticación (BFF)

El backend está en `http://localhost:8080` (`API_URL`). El navegador **nunca** ve tokens.

Endpoints BFF (Route Handlers, same-origin):

- `POST /api/auth/login` `{ email, password }` → llama `POST {API}/api/v1/auth/login`, guarda cookies y devuelve el usuario.
- `POST /api/auth/access-requests` (anónimo), `/forgot-password`, `/reset-password` → proxies finos.
- **No hay autoregistro** (ERP): no crear flujos de alta por el propio usuario.
- `POST /api/auth/logout` → revoca refresh en el API y borra cookies.
- `POST /api/auth/refresh` → rota tokens; usado por `proxy.ts` y por el cliente ante 401.
- `GET /api/auth/session` → usuario actual desde `/me` (o `null`).

Cookies (HttpOnly, `SameSite=Lax`, `Secure` en prod, `Path=/`):

- `kpi_at` access token (15 min, JWT)
- `kpi_rt` refresh token (7 días, rotativo)
  Nunca `localStorage`, nunca `document.cookie` para tokens, nunca exponer el refresh al cliente.

Reglas:

- `proxy.ts` protege `(app)/*`: sin `kpi_at` ni `kpi_rt` → redirect a `/login?next=...`.
- Si `kpi_at` expiró y hay `kpi_rt`, `proxy.ts` renueva contra el backend y reescribe cookies en la respuesta.
- Fallo de refresh → limpiar cookies y redirigir a `/login`.
- Mutaciones same-origin: validar `Origin`/`Sec-Fetch-Site` en los Route Handlers (CSRF).
- Errores del API: ProblemDetails → mapear `extensions.code` a mensajes en español.

Contrato completo del API: `../kpi-platform-api/docs/auth.md` (solo lectura).

## Convenciones TypeScript

- `strict: true`; prohibido `any` (usa `unknown` + Zod). Prohibido `as` para saltarse tipos.
- Todo límite externo (env, respuestas API, formularios) se valida con Zod.
- Componentes: function declarations, props tipadas, sin `React.FC`. Server Components no llevan hooks.
- Nombres de archivo `kebab-case`; componentes `PascalCase`; hooks `use-*`.
- Textos de UI en **español** (es-MX), tono profesional y directo. Fechas con `Intl`.
- Fechas/números: formatear en servidor o con `Intl` consistente; nunca concatenar strings de fecha.

## UI / UX (nivel producción)

- Cargar skills `frontend-design`, `accessibility` y `modern-web-guidance` antes de diseñar pantallas.
- WCAG 2.2 AA: focus visible, labels reales, contraste ≥ 4.5:1, navegación por teclado, `aria-*` solo cuando haga falta.
- Mobile-first; breakpoints Tailwind. Probar 390px, 768px, 1280px.
- Loading: skeletons, no spinners genéricos. Error: mensajes accionables + retry. Empty states diseñados.
- Sin gradientes morados genéricos, sin cards flotantes sin jerarquía, sin emojis decorativos.
- Dark mode con `next-themes` + tokens CSS (`globals.css`). No hardcodear colores hex en componentes.
- Tipografía del preset shadcn (Geist). No añadir fuentes sin decisión.

### Marca PeopleNet (tokens en `globals.css`)

- `primary` azul de acción (botones, enlaces, foco) · `brand` azul profundo (superficies y acentos de texto)
  · `highlight` amarillo **solo como acento** (chips, líneas, puntos), nunca botón primario.
- Superficies de marca con la utilidad `bg-brand-surface` + texto `text-panel-foreground` / `text-panel-muted`.
- Radios: controles `rounded-lg` (12px), tarjetas `rounded-xl`/`rounded-2xl`, hero `rounded-3xl`.
  Sombras `shadow-soft` / `shadow-raised` (tintadas con navy, nunca negro).
- Shell claro: sidebar blanca con ítem activo en pill azul; topbar blanca. Login: panel azul + card blanca.

### Fotografía y shell ERP

- Fotos en `public/images/people` (`login-hero.webp`, `team.jpg`, `reflection.jpg`, `wellbeing.jpg`)
  siempre con `next/image`, `sizes` y `priority` solo sobre el pliegue; texto encima con overlay
  (`bg-hero-overlay`) para contraste AA.
- Sidebar (PN-15): blanco con borde sutil en claro y navy elevado en oscuro (tokens `--sidebar-*`).
  Expandido: Dashboard + grupos desplegables (`aria-expanded`, se abre el de la ruta activa). Compacto:
  riel de iconos con tooltip y menú anclado por grupo (Radix DropdownMenu). Móvil: drawer (Radix Sheet).
  Estructura y permisos en `components/layout/nav-items.ts` (`navGroupsFor`).
- Cursores: `globals.css` da `pointer` a toda acción habilitada y `not-allowed` a deshabilitadas; los
  campos de texto conservan su cursor. No reintroducir `cursor-default` en componentes interactivos.
- Tiles pastel `bg-tile-{blue,green,yellow,cyan}` + `text-tile-*-foreground`.
- Constantes compartidas entre server y client fuera de módulos `"use client"` (un import de servidor
  desde un módulo cliente recibe una referencia, no el valor).

### Iconos (regla obligatoria)

- **Prohibido escribir `<svg>` a mano.** Iconografía exclusivamente con `lucide-react`
  (`import { XIcon } from "lucide-react"`), siempre con `aria-hidden="true"` si es decorativo o
  con nombre accesible en el control que lo contiene.
- ESLint lo bloquea (`no-restricted-syntax` sobre `JSXOpeningElement[name.name='svg']`) en `src/**`,
  excepto `src/components/ui/**` (código generado por shadcn). `tests/lint/icon-rule.test.ts` lo verifica.
- Marca e ilustraciones: PNG oficiales en `public/brand` y `public/illustrations` con `next/image`
  (ver `components/layout/brand-mark.tsx`, `components/layout/empty-state.tsx`). Acentos geométricos en CSS.
- Una segunda librería de iconos requiere ADR en `docs/adr/`.

## Comandos

```bash
npm run dev          # http://localhost:3000
npm run build        # build de producción (debe pasar sin warnings)
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # Vitest (run)
npm run test:watch   # Vitest watch
npm run e2e          # Playwright (requiere API arriba o mocks)
```

Variables (`.env.local`, ignorado por git; `.env.example` versionado):
`API_URL=http://localhost:8080`, `NEXT_PUBLIC_APP_NAME=KPI Platform`, `SESSION_SECRET` (≥32 bytes, solo para firmas locales si aplica).

## Testing

- Unit: schemas Zod, mapeo de errores, utilidades de sesión, componentes de formulario.
- E2E: login feliz, credenciales inválidas, ruta protegida redirige, logout limpia sesión.
- No mockear `next/headers` en tests de integración de Route Handlers salvo necesidad; preferir unit del núcleo.

## Definition of Done

1. `npm run lint`, `npm run typecheck` y `npm run build` sin errores.
2. `npm test` verde. E2E mínimo del flujo de auth (si el API está disponible).
3. Sin `any`, sin `console.log`, sin TODOs sin issue.
4. Accesibilidad verificada con teclado y axe (sin violaciones críticas).
5. Documentación actualizada si cambia el contrato BFF.

## Guardrails

- **No** modificar `../kpi-management-plataform/`, `../kpis-ms/` ni otros repos.
- **No** `git push`, **no** reescribir historia.
- No instales librerías de UI alternativas (MUI, Chakra, Ant). shadcn/ui es la base.
- El paquete `shadcn` es **devDependency obligatoria**: `globals.css` importa `shadcn/tailwind.css`
  (tokens del preset). Añade componentes con `npx shadcn@latest add <name>`; no lo borres del `package.json`.
- Vitest: la config es `vitest.config.mts` (ESM). No la renombres a `.ts` sin declarar `"type": "module"`.
- **No** crear servidores en primer plano que bloqueen la sesión: usar `npm run dev` en background solo si hace falta.
- **No** cambiar `next.config.ts` sin justificarlo (React Compiler y Turbopack están activos).
- Commit al terminar con mensaje convencional (`feat(auth): ...`).
