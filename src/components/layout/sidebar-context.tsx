"use client";

import { createContext, use, useState, type ReactNode } from "react";

import { SIDEBAR_COOKIE } from "@/lib/ui-preferences";

const ONE_YEAR = 60 * 60 * 24 * 365;

type SidebarState = {
  collapsed: boolean;
  toggle: () => void;
};

const SidebarContext = createContext<SidebarState>({
  collapsed: false,
  toggle: () => undefined,
});

/**
 * Estado del riel lateral (expandido/colapsado). La preferencia se guarda en una cookie
 * `SameSite=Lax` para que el layout del servidor renderice el ancho correcto en la primera carga.
 */
export function SidebarProvider({
  initialCollapsed,
  children,
}: {
  initialCollapsed: boolean;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "collapsed" : "expanded"}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`;
  }

  return (
    <SidebarContext value={{ collapsed, toggle }}>{children}</SidebarContext>
  );
}

export function useSidebar(): SidebarState {
  return use(SidebarContext);
}

/** Contexto forzado (p. ej. el sheet móvil siempre muestra etiquetas). */
export function SidebarExpanded({ children }: { children: ReactNode }) {
  return (
    <SidebarContext value={{ collapsed: false, toggle: () => undefined }}>
      {children}
    </SidebarContext>
  );
}
