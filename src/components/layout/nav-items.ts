import {
  ChartNoAxesColumnIcon,
  CircleUserRoundIcon,
  ClipboardCheckIcon,
  ShieldCheckIcon,
  FileTextIcon,
  FileUpIcon,
  InboxIcon,
  LayoutDashboardIcon,
  MailIcon,
  MonitorSmartphoneIcon,
  TargetIcon,
  UserCogIcon,
  UserRoundIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

import type { AdminCapabilities } from "@/lib/auth/permissions";

export type NavItem = {
  label: string;
  icon: LucideIcon;
} & ({ href: string; disabled?: false } | { href?: undefined; disabled: true });

/** Destino principal fuera de grupos (primer ítem del riel y de la vista expandida). */
export const HOME_NAV = {
  label: "Dashboard",
  href: "/dashboard",
  icon: LayoutDashboardIcon,
} as const satisfies NavItem;

/** Módulos anunciados que aún no tienen ruta. */
const UPCOMING_NAV: readonly NavItem[] = [
  { label: "Indicadores", icon: TargetIcon, disabled: true },
  { label: "Equipos", icon: UsersIcon, disabled: true },
  { label: "Evaluaciones", icon: ClipboardCheckIcon, disabled: true },
  { label: "Reportes", icon: FileTextIcon, disabled: true },
];

export const PRIMARY_NAV: readonly NavItem[] = [HOME_NAV, ...UPCOMING_NAV];

export const ACCOUNT_NAV: readonly NavItem[] = [
  { label: "Mi perfil", href: "/settings/profile", icon: UserRoundIcon },
  {
    label: "Sesiones",
    href: "/settings/sessions",
    icon: MonitorSmartphoneIcon,
  },
];

type AdminNavItem = NavItem & { requires: keyof AdminCapabilities };

const ADMIN_NAV: readonly AdminNavItem[] = [
  {
    label: "Usuarios",
    href: "/admin/users",
    icon: UserCogIcon,
    requires: "canReadUsers",
  },
  {
    label: "Solicitudes",
    href: "/admin/access-requests",
    icon: InboxIcon,
    requires: "canWriteUsers",
  },
  {
    label: "Importar",
    href: "/admin/users/import",
    icon: FileUpIcon,
    requires: "canImportUsers",
  },
  {
    label: "Correos",
    href: "/admin/notifications",
    icon: MailIcon,
    requires: "canSendNotifications",
  },
];

/** Ítems de administración visibles según permisos. Vacío = el grupo no se muestra. */
export function adminNavFor(capabilities: AdminCapabilities): NavItem[] {
  return ADMIN_NAV.filter((item) => capabilities[item.requires]);
}

export type NavGroup = {
  id: "performance" | "admin" | "account";
  label: string;
  icon: LucideIcon;
  items: readonly NavItem[];
  /** Abierto al montar (además, siempre se abre el grupo que contiene la ruta activa). */
  defaultOpen: boolean;
};

/**
 * Estructura del sidebar (PN-15): Dashboard suelto + grupos desplegables. Los grupos sin ítems
 * autorizados no se renderizan; "Desempeño" agrupa los módulos aún no disponibles.
 */
export function navGroupsFor(capabilities: AdminCapabilities): NavGroup[] {
  const groups: NavGroup[] = [
    {
      id: "performance",
      label: "Desempeño",
      icon: ChartNoAxesColumnIcon,
      items: UPCOMING_NAV,
      defaultOpen: false,
    },
    {
      id: "admin",
      label: "Administración",
      icon: ShieldCheckIcon,
      items: adminNavFor(capabilities),
      defaultOpen: true,
    },
    {
      id: "account",
      label: "Cuenta",
      icon: CircleUserRoundIcon,
      items: ACCOUNT_NAV,
      defaultOpen: false,
    },
  ];
  return groups.filter((group) => group.items.length > 0);
}

/**
 * Ítem activo por prefijo más largo: en `/admin/users/import` se marca "Importar",
 * no "Usuarios".
 */
export function activeHref(
  pathname: string,
  items: readonly NavItem[],
): string | null {
  let best: string | null = null;
  for (const item of items) {
    if (!item.href) continue;
    const matches =
      pathname === item.href || pathname.startsWith(`${item.href}/`);
    if (matches && (!best || item.href.length > best.length)) best = item.href;
  }
  return best;
}

/** Títulos de página para el topbar (ruta → [sección, título]). */
export const PAGE_TITLES: Record<string, { section?: string; title: string }> =
  {
    "/dashboard": { title: "Dashboard" },
    "/settings/profile": { section: "Cuenta", title: "Mi perfil" },
    "/settings/sessions": { section: "Cuenta", title: "Sesiones activas" },
    "/admin/users": { section: "Administración", title: "Usuarios" },
    "/admin/access-requests": {
      section: "Administración",
      title: "Solicitudes de acceso",
    },
    "/admin/users/import": {
      section: "Administración",
      title: "Importar usuarios",
    },
    "/admin/notifications": {
      section: "Administración",
      title: "Correos masivos",
    },
  };
