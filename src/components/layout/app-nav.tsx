"use client";

import { ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState, type ReactElement } from "react";

import {
  ACCOUNT_NAV,
  HOME_NAV,
  PRIMARY_NAV,
  activeHref,
  adminNavFor,
  navGroupsFor,
  type NavGroup,
  type NavItem,
} from "@/components/layout/nav-items";
import { useSidebar } from "@/components/layout/sidebar-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  /** Se invoca al navegar (cierra el drawer móvil). */
  onNavigate?: () => void;
};

type Badges = Readonly<Record<string, number>>;

/** Base de toda fila del sidebar: altura táctil ≥ 40px, foco visible, transición solo de color. */
const rowBase =
  "group/row relative flex w-full items-center gap-3 rounded-xl text-sm outline-none transition-[background-color,color,box-shadow] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar";

/** Pill activa: azul PeopleNet profundo → cian, con sombra tintada. */
const activePill =
  "bg-brand-gradient font-semibold text-sidebar-primary-foreground shadow-[0_10px_22px_-14px_var(--sidebar-primary)]";

const idleRow =
  "font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";

function formatBadge(count: number): string {
  return count > 99 ? "99+" : String(count);
}

function groupCount(group: NavGroup, badges: Badges): number {
  return group.items.reduce(
    (sum, item) => sum + (item.href ? (badges[item.href] ?? 0) : 0),
    0,
  );
}

function CountBadge({ count, compact }: { count: number; compact?: boolean }) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-full bg-highlight font-bold text-highlight-foreground tabular-nums",
        compact
          ? "absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[0.6rem] ring-2 ring-sidebar"
          : "h-5 min-w-5 px-1.5 text-[0.7rem]",
      )}
    >
      {formatBadge(count)}
      <span className="sr-only"> pendientes</span>
    </span>
  );
}

/** Tooltip lateral para el riel compacto (aparece también al enfocar con teclado). */
function RailTooltip({
  label,
  children,
}: {
  label: string;
  children: ReactElement;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={12}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

/* ───────────────────────────── Vista expandida ───────────────────────────── */

function ExpandedLink({
  item,
  current,
  badges,
  onNavigate,
  nested = false,
}: {
  item: NavItem;
  current: string | null;
  badges: Badges;
  onNavigate?: () => void;
  nested?: boolean;
}) {
  const Icon = item.icon;
  const height = nested ? "h-9 px-3" : "h-10 px-3";

  if (item.disabled) {
    return (
      <span
        aria-disabled="true"
        className={cn(rowBase, height, "cursor-not-allowed text-sidebar-muted")}
      >
        <Icon aria-hidden="true" className="size-4 shrink-0 opacity-80" />
        <span className="flex-1 truncate">{item.label}</span>
        <span className="rounded-md bg-sidebar-accent px-1.5 py-0.5 text-[0.7rem] font-medium text-sidebar-muted">
          Pronto
        </span>
      </span>
    );
  }

  const active = item.href === current;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(rowBase, height, active ? activePill : idleRow)}
    >
      <Icon
        aria-hidden="true"
        className={cn("shrink-0", nested ? "size-4" : "size-[1.1rem]")}
      />
      <span className="flex-1 truncate">{item.label}</span>
      <CountBadge count={badges[item.href] ?? 0} />
    </Link>
  );
}

function ExpandedGroup({
  group,
  current,
  badges,
  onNavigate,
}: {
  group: NavGroup;
  current: string | null;
  badges: Badges;
  onNavigate?: () => void;
}) {
  const panelId = useId();
  const containsActive = group.items.some((item) => item.href === current);
  const [open, setOpen] = useState(group.defaultOpen || containsActive);
  // Al navegar hacia un destino del grupo, se abre (estado derivado sin efecto).
  const [prevContainsActive, setPrevContainsActive] = useState(containsActive);
  if (containsActive !== prevContainsActive) {
    setPrevContainsActive(containsActive);
    if (containsActive) setOpen(true);
  }

  const Icon = group.icon;
  const pending = groupCount(group, badges);

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          rowBase,
          "h-10 px-3",
          containsActive && !open
            ? "bg-sidebar-accent font-semibold text-sidebar-primary dark:text-sidebar-accent-foreground"
            : containsActive
              ? "font-semibold text-sidebar-primary hover:bg-sidebar-accent dark:text-sidebar-accent-foreground"
              : idleRow,
        )}
      >
        <Icon aria-hidden="true" className="size-[1.1rem] shrink-0" />
        <span className="flex-1 truncate text-left">{group.label}</span>
        {open ? null : <CountBadge count={pending} />}
        <ChevronDownIcon
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-sidebar-muted transition-transform duration-200 ease-out",
            open && "rotate-180",
          )}
        />
      </button>
      <div
        id={panelId}
        data-state={open ? "open" : "closed"}
        inert={!open}
        className="nav-collapsible"
      >
        <div>
          <ul
            aria-label={group.label}
            className="mt-1 ml-[1.375rem] flex flex-col gap-0.5 border-l border-sidebar-border pb-1 pl-2.5"
          >
            {group.items.map((item) => (
              <li key={item.label}>
                <ExpandedLink
                  item={item}
                  current={current}
                  badges={badges}
                  onNavigate={onNavigate}
                  nested
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </li>
  );
}

/* ───────────────────────────── Riel compacto ───────────────────────────── */

const railButton =
  "relative flex size-11 items-center justify-center rounded-xl outline-none transition-[background-color,color,box-shadow] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar";

function RailLink({
  item,
  current,
  badges,
}: {
  item: NavItem & { href: string };
  current: string | null;
  badges: Badges;
}) {
  const Icon = item.icon;
  const active = item.href === current;
  const count = badges[item.href] ?? 0;
  return (
    <RailTooltip label={item.label}>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          railButton,
          active
            ? activePill
            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        )}
      >
        <Icon aria-hidden="true" className="size-5" />
        <span className="sr-only">{item.label}</span>
        <CountBadge count={count} compact />
      </Link>
    </RailTooltip>
  );
}

/**
 * Grupo en el riel: botón con menú anclado a la derecha (Radix DropdownMenu). Enter/Espacio/↓
 * abren, flechas recorren destinos, Escape cierra y devuelve el foco al icono.
 */
function RailGroup({
  group,
  current,
  badges,
}: {
  group: NavGroup;
  current: string | null;
  badges: Badges;
}) {
  const Icon = group.icon;
  const containsActive = group.items.some((item) => item.href === current);
  const pending = groupCount(group, badges);
  const label =
    pending > 0 ? `${group.label} (${pending} pendientes)` : group.label;

  return (
    <DropdownMenu modal={false}>
      <RailTooltip label={group.label}>
        <DropdownMenuTrigger
          aria-label={label}
          className={cn(
            railButton,
            containsActive
              ? activePill
              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground",
          )}
        >
          <Icon aria-hidden="true" className="size-5" />
          <CountBadge count={pending} compact />
        </DropdownMenuTrigger>
      </RailTooltip>
      <DropdownMenuContent
        side="right"
        align="start"
        sideOffset={30}
        collisionPadding={12}
        className="w-60 rounded-xl p-1.5 shadow-raised"
      >
        <DropdownMenuLabel className="px-2.5 pt-1.5 pb-1 text-xs font-semibold text-muted-foreground">
          {group.label}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="mx-1" />
        {group.items.map((item) => {
          const ItemIcon = item.icon;
          if (item.disabled) {
            return (
              <DropdownMenuItem
                key={item.label}
                disabled
                className="h-9 gap-2.5 rounded-lg px-2.5"
              >
                <ItemIcon aria-hidden="true" />
                <span className="flex-1">{item.label}</span>
                <span className="text-[0.7rem] font-medium">Pronto</span>
              </DropdownMenuItem>
            );
          }
          const active = item.href === current;
          const count = badges[item.href] ?? 0;
          return (
            <DropdownMenuItem
              key={item.label}
              asChild
              className={cn(
                "h-9 gap-2.5 rounded-lg px-2.5",
                active &&
                  "bg-accent font-semibold text-accent-foreground [&_svg]:text-primary dark:[&_svg]:text-accent-foreground",
              )}
            >
              <Link href={item.href} aria-current={active ? "page" : undefined}>
                <ItemIcon aria-hidden="true" />
                <span className="flex-1 truncate">{item.label}</span>
                <CountBadge count={count} />
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ───────────────────────────── Navegación ───────────────────────────── */

/**
 * Navegación principal (PN-15). Expandida: Dashboard + grupos desplegables con `aria-expanded`
 * (se abre el que contiene la ruta activa). Compacta: riel de iconos con tooltips y menús
 * anclados por grupo. Los destinos salen siempre de los permisos vigentes.
 */
export function AppNav({ capabilities, badges = {}, onNavigate }: AppNavProps) {
  const pathname = usePathname();
  const { collapsed } = useSidebar();
  const groups = navGroupsFor(capabilities);
  const current = activeHref(pathname, [
    ...PRIMARY_NAV,
    ...adminNavFor(capabilities),
    ...ACCOUNT_NAV,
  ]);

  if (collapsed) {
    return (
      <nav aria-label="Principal">
        <ul className="flex flex-col items-center gap-1.5">
          <li>
            <RailLink item={HOME_NAV} current={current} badges={badges} />
          </li>
          <li aria-hidden="true" className="my-1 h-px w-8 bg-sidebar-border" />
          {groups.map((group) => (
            <li key={group.id}>
              <RailGroup group={group} current={current} badges={badges} />
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Principal">
      <ul className="flex flex-col gap-1">
        <li>
          <ExpandedLink
            item={HOME_NAV}
            current={current}
            badges={badges}
            onNavigate={onNavigate}
          />
        </li>
        <li aria-hidden="true" className="mx-3 my-2 h-px bg-sidebar-border" />
        {groups.map((group) => (
          <ExpandedGroup
            key={group.id}
            group={group}
            current={current}
            badges={badges}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </nav>
  );
}
