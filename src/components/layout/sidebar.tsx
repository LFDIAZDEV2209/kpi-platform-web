"use client";

import {
  Building2Icon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { AppNav } from "@/components/layout/app-nav";
import { BrandMark } from "@/components/layout/brand-mark";
import { useSidebar } from "@/components/layout/sidebar-context";
import { initialsOf } from "@/components/layout/user-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { AdminCapabilities } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";

export type ShellUser = { name: string; email: string; tenantName: string };

/** Tarjeta de usuario y organización (tenant) al pie de la navegación. */
export function UserTenantCard({
  user,
  compact = false,
}: {
  user: ShellUser;
  compact?: boolean;
}) {
  const tenant = user.tenantName || "Organización sin nombre";
  const avatar = (
    <span
      aria-hidden="true"
      className="bg-brand-gradient flex size-9 shrink-0 items-center justify-center rounded-[10px] text-xs font-bold text-sidebar-primary-foreground"
    >
      {initialsOf(user.name, user.email)}
    </span>
  );

  if (compact) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            tabIndex={0}
            className="flex justify-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            {avatar}
            <span className="sr-only">
              {user.name || user.email}, {tenant}
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={10}>
          {user.name || user.email} · {tenant}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-xl bg-sidebar-accent p-3">
      {avatar}
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-semibold text-sidebar-accent-foreground">
          {user.name || user.email}
        </span>
        <span className="flex items-center gap-1 truncate text-xs text-sidebar-muted">
          <Building2Icon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="sr-only">Organización: </span>
          <span className="truncate" data-testid="sidebar-tenant">
            {tenant}
          </span>
        </span>
      </div>
    </div>
  );
}

/**
 * Sidebar ERP (desktop, PN-15): blanco con borde sutil en claro y navy elevado en oscuro.
 * Expandido muestra grupos desplegables; compacto, un riel de iconos con menús anclados.
 * La preferencia se persiste; el control de colapso conserva su lugar al pie.
 */
export function Sidebar({
  capabilities,
  badges,
  user,
}: {
  capabilities: AdminCapabilities;
  badges?: Readonly<Record<string, number>>;
  user: ShellUser;
}) {
  const { collapsed, toggle } = useSidebar();

  return (
    <aside
      aria-label="Barra lateral"
      data-collapsed={collapsed}
      className={cn(
        "bg-sidebar-surface fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-sidebar-border text-sidebar-foreground transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:flex",
        collapsed ? "w-20" : "w-68",
      )}
    >
      <div
        className={cn(
          "flex h-18 shrink-0 items-center gap-2 border-b border-sidebar-border",
          collapsed ? "justify-center px-3" : "px-5",
        )}
      >
        <Link
          href="/dashboard"
          className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
        >
          <BrandMark compact={collapsed} />
        </Link>
      </div>

      <div
        className={cn(
          "flex-1 overflow-x-hidden overflow-y-auto py-4",
          collapsed ? "px-3" : "px-4",
        )}
      >
        <AppNav capabilities={capabilities} badges={badges} />
      </div>

      <div
        className={cn(
          "flex shrink-0 flex-col gap-3 border-t border-sidebar-border py-4",
          collapsed ? "px-3" : "px-4",
        )}
      >
        <UserTenantCard user={user} compact={collapsed} />
        <SidebarToggle collapsed={collapsed} onToggle={toggle} />
      </div>
    </aside>
  );
}

function SidebarToggle({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const Icon = collapsed ? PanelLeftOpenIcon : PanelLeftCloseIcon;
  const label = collapsed ? "Expandir barra lateral" : "Contraer barra lateral";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-expanded={!collapsed}
      className={cn(
        "flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-medium text-sidebar-muted transition-colors outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        collapsed && "justify-center px-0",
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      {collapsed ? null : <span>Contraer</span>}
    </button>
  );
}

/** Columna de contenido: su margen sigue el ancho del riel. */
export function ShellContent({ children }: { children: ReactNode }) {
  const { collapsed } = useSidebar();
  return (
    <div
      className={cn(
        "flex min-h-dvh flex-col transition-[padding] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
        collapsed ? "lg:pl-20" : "lg:pl-68",
      )}
    >
      {children}
    </div>
  );
}
