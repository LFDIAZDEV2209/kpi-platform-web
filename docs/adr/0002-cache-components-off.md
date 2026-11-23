# ADR 0002 — Cache Components desactivado en la base

- Estado: aceptado
- Fecha: 2026-11-23

## Contexto

`create-next-app` habilita `cacheComponents: true` por defecto en Next.js 16.4. Cache Components cambia el
modelo de datos: todo lo dinámico debe declararse explícitamente (`use cache`, Suspense, `connection()`),
y cualquier acceso no declarado falla o se comporta de forma distinta.

La base actual es un BFF de autenticación con datos por usuario y cookies. No existe todavía una estrategia
de caché por dominio ni se han definido reglas de invalidación.

## Decisión

Desactivar `cacheComponents` en `next.config.ts` hasta que exista una estrategia de caché definida por módulo.
Mantener `reactCompiler` y Turbopack.

## Consecuencias

- El modelo de datos es el clásico: `fetch` dinámico por defecto en rutas con cookies.
- Menos fricción para los agentes y para el flujo de auth.
- Se reevalúa al construir los primeros módulos de negocio (KPIs, reportes) con requisitos de rendimiento.
