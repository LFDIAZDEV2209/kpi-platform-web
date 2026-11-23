import {
  ClipboardCheckIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  TargetIcon,
  UserRoundIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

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
];

/** Títulos de página para el topbar (ruta → [sección, título]). */
export const PAGE_TITLES: Record<string, { section?: string; title: string }> =
  {
    "/dashboard": { title: "Dashboard" },
    "/settings/profile": { section: "Cuenta", title: "Mi perfil" },
  };
