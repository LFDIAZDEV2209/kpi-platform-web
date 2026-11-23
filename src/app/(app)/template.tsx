import type { ReactNode } from "react";

/**
 * Se vuelve a montar en cada navegación: transición de entrada suave (opacidad + 6px).
 * `animate-page` se desactiva con `prefers-reduced-motion` (regla global en `globals.css`).
 */
export default function AppTemplate({ children }: { children: ReactNode }) {
  return <div className="animate-page">{children}</div>;
}
