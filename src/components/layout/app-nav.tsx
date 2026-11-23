"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import {
  ACCOUNT_NAV,
  PRIMARY_NAV,
  type NavItem,
} from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

type AppNavProps = {
  /** Se invoca al navegar (p. ej. para cerrar el sheet móvil). */
  onNavigate?: () => void;
};

const itemBase =
  "group flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring/50";

function NavList({
  items,
  label,
  onNavigate,
}: { items: readonly NavItem[]; label: string } & AppNavProps) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-1">
      <p className="px-2.5 pb-1 font-mono text-[0.68rem] tracking-[0.16em] text-muted-foreground uppercase">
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
                  <Icon aria-hidden="true" className="size-4 shrink-0 opacity-70" />
                  <span className="flex-1">{item.label}</span>
                  <Badge
                    variant="outline"
                    className="h-5 px-1.5 text-[0.65rem] font-normal text-muted-foreground"
                  >
                    Próximamente
                  </Badge>
                </span>
              </li>
            );
          }
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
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
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-brand"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn("size-4", active && "text-brand")}
                />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AppNav({ onNavigate }: AppNavProps) {
  return (
    <nav aria-label="Principal" className="flex flex-col gap-7">
      <NavList items={PRIMARY_NAV} label="Plataforma" onNavigate={onNavigate} />
      <NavList items={ACCOUNT_NAV} label="Cuenta" onNavigate={onNavigate} />
    </nav>
  );
}
