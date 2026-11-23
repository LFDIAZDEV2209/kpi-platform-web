# ADR 0003 — Sin cache handler de Next.js por ahora

- Estado: aceptado
- Fecha: 2026-11-23

## Contexto

Next.js 16 permite compartir la caché de ISR/`fetch`/`use cache` entre instancias con un
`cacheHandler` respaldado por Valkey/Redis. El portal actual es un BFF autenticado: las páginas
dependen de cookies y no usa ISR ni `use cache` (`cacheComponents` está desactivado, ADR 0002).
Añadir un handler distribuido ahora solo agrega una dependencia, configuración de TLS y riesgo de
servir contenido de un usuario a otro si se cachea una respuesta dinámica.

## Decisión

No configurar `cacheHandler` en esta fase. La caché de servidor vive en el API (Valkey + HybridCache)
para los read models que lo necesiten. El frontend usa:

- `no-store` explícito en datos por usuario (BFF/Server Components).
- Assets estáticos inmutables con hash de Next.
- TanStack Query para estado de cliente no sensible (listas admin, jobs), con `staleTime` corto.

## Consecuencias

- Menos superficie de error y de fuga de datos entre usuarios.
- Si en el futuro se usan páginas ISR/`use cache` de contenido público, se reevalúa con
  `@mrjasonroy/cache-components-cache-handler` o equivalente, fijando la versión a la de Next.
- La invalidación de datos de negocio se hará por API (`revalidateTag` solo cuando exista caché pública).
