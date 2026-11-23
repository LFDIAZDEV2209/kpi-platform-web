"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactElement } from "react";

import {
  ACCOUNT_NAV,
  PRIMARY_NAV,
  activeHref,
  adminNavFor,
  type NavItem,
} from "@/components/layout/nav-items";
import { useSidebar } from "@/components/layout/sidebar-context";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { AdminCapabilities } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";

type AppNavProps = {
  capabilities: AdminCapabilities;
  /** Contadores por href (p. ej. solicitudes de acceso pendientes). */
  badges?: Readonly<Record<string, number>>;
  /** Se invoca al navegar (cierra el sheet móvil). */
  onNavigate?: () => void;
};

type NavListProps = {
  items: readonly NavItem[];
  label: string;
  current: string | null;
  badges: Readonly<Record<string, number>>;
  onNavigate?: () => void;
};

const itemBase =
  "group relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-[background-color,color,box-shadow] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring";

function formatBadge(count: number): string {
  return count > 99 ? "99+" : String(count);
}

/** Con el riel colapsado, cada ítem muestra su etiqueta en un tooltip a la derecha. */
function WithTooltip({
  label,
  enabled,
  children,
}: {
  label: string;
  enabled: boolean;
  children: ReactElement;
}) {
  if (!enabled) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={10}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

function NavList({ items, label, current, badges, onNavigate }: NavListProps) {
  const { collapsed } = useSidebar();

  return (
    <div className="flex flex-col gap-1">
      <p
        className={cn(
          "px-3 pb-1.5 text-[0.7rem] font-semibold tracking-[0.08em] text-sidebar-muted uppercase",
          collapsed && "sr-only",
        )}
      >
        {label}
      </p>
      <ul className="flex flex-col gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          if (item.disabled) {
            return (
              <li key={item.label}>
                <WithTooltip
                  label={`${item.label} (pronto)`}
                  enabled={collapsed}
                >
                  <span
                    aria-disabled="true"
                    tabIndex={collapsed ? 0 : undefined}
                    className={cn(
                      itemBase,
                      "cursor-not-allowed text-sidebar-muted",
                      collapsed && "justify-center px-0",
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className="size-[1.1rem] shrink-0 opacity-75"
                    />
                    <span className={cn("flex-1", collapsed && "sr-only")}>
                      {item.label}
                    </span>
                    {collapsed ? null : (
                      <span className="rounded-md bg-sidebar-accent px-1.5 py-0.5 text-xs font-medium text-sidebar-foreground">
                        Pronto
                      </span>
                    )}
                  </span>
                </WithTooltip>
              </li>
            );
          }
          const active = item.href === current;
          const count = badges[item.href] ?? 0;
          return (
            <li key={item.label}>
              <WithTooltip label={item.label} enabled={collapsed}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    itemBase,
                    collapsed && "justify-center px-0",
                    active
                      ? "bg-brand-gradient font-semibold text-sidebar-primary-foreground shadow-[0_8px_20px_-10px_var(--sidebar-primary)] before:absolute before:top-2.5 before:-left-4 before:h-5 before:w-1 before:rounded-r-full before:bg-highlight"
                      : "font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="size-[1.1rem] shrink-0" />
                  <span
                    className={cn("flex-1 truncate", collapsed && "sr-only")}
                  >
                    {item.label}
                  </span>
                  {count > 0 ? (
                    <span
                      className={cn(
                        "flex h-5 min-w-5 items-center justify-center rounded-full bg-highlight px-1.5 text-[0.7rem] font-bold text-highlight-foreground tabular-nums",
                        collapsed &&
                          "absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[0.6rem]",
                      )}
                    >
                      {formatBadge(count)}
                      <span className="sr-only"> pendientes</span>
                    </span>
                  ) : null}
                </Link>
              </WithTooltip>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AppNav({ capabilities, badges = {}, onNavigate }: AppNavProps) {
  const pathname = usePathname();
  const adminItems = adminNavFor(capabilities);
  const current = activeHref(pathname, [
    ...PRIMARY_NAV,
    ...adminItems,
    ...ACCOUNT_NAV,
  ]);

  return (
    <nav aria-label="Principal" className="flex flex-col gap-6">
      <NavList
        items={PRIMARY_NAV}
        label="Plataforma"
        current={current}
        badges={badges}
        onNavigate={onNavigate}
      />
      {adminItems.length > 0 ? (
        <NavList
          items={adminItems}
          label="Administración"
          current={current}
          badges={badges}
          onNavigate={onNavigate}
        />
      ) : null}
      <NavList
        items={ACCOUNT_NAV}
        label="Cuenta"
        current={current}
        badges={badges}
        onNavigate={onNavigate}
      />
    </nav>
  );
}
