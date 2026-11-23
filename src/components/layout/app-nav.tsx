"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import {
  ACCOUNT_NAV,
  PRIMARY_NAV,
  activeHref,
  adminNavFor,
  type NavItem,
} from "@/components/layout/nav-items";
import type { AdminCapabilities } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";

type AppNavProps = {
  /** Se invoca al navegar (p. ej. para cerrar el sheet móvil). */
  onNavigate?: () => void;
};

type NavListProps = AppNavProps & {
  items: readonly NavItem[];
  label: string;
  /** href activo calculado sobre toda la navegación (prefijo más largo). */
  current: string | null;
};

const itemBase =
  "group flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring/50";

function NavList({ items, label, onNavigate, current }: NavListProps) {
  return (
    <div className="flex flex-col gap-1">
      <p className="px-3 pb-1.5 text-xs font-semibold text-muted-foreground">
        {label}
      </p>
      <ul className="flex flex-col gap-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          if (item.disabled) {
            return (
              <li key={item.label}>
                <span
                  aria-disabled="true"
                  className={cn(
                    itemBase,
                    "cursor-not-allowed text-muted-foreground",
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className="size-[1.1rem] shrink-0 opacity-70"
                  />
                  <span className="flex-1">{item.label}</span>
                  <Badge
                    variant="secondary"
                    className="h-5 rounded-md px-1.5 text-xs font-medium text-muted-foreground"
                  >
                    Pronto
                  </Badge>
                </span>
              </li>
            );
          }
          const active = item.href === current;
          return (
            <li key={item.label}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  itemBase,
                  "relative",
                  active
                    ? "bg-sidebar-primary font-semibold text-sidebar-primary-foreground shadow-soft"
                    : "font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon aria-hidden="true" className="size-[1.1rem] shrink-0" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AppNav({
  onNavigate,
  capabilities,
}: AppNavProps & { capabilities: AdminCapabilities }) {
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
        onNavigate={onNavigate}
        current={current}
      />
      {adminItems.length > 0 ? (
        <NavList
          items={adminItems}
          label="Administración"
          onNavigate={onNavigate}
          current={current}
        />
      ) : null}
      <NavList
        items={ACCOUNT_NAV}
        label="Cuenta"
        onNavigate={onNavigate}
        current={current}
      />
    </nav>
  );
}
