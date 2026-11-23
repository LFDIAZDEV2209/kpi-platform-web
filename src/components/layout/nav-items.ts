import {
  ClipboardCheckIcon,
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

export const PRIMARY_NAV: readonly NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboardIcon },
  { label: "Indicadores", icon: TargetIcon, disabled: true },
  { label: "Equipos", icon: UsersIcon, disabled: true },
  { label: "Evaluaciones", icon: ClipboardCheckIcon, disabled: true },
  { label: "Reportes", icon: FileTextIcon, disabled: true },
];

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
