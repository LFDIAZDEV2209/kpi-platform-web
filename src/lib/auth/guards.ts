import "server-only";

import { redirect } from "next/navigation";

import { hasPermission, type Permission } from "@/lib/auth/permissions";
import { requireSession, type Session } from "@/lib/auth/session";

/**
 * Exige sesión y permiso en Server Components. Sin sesión → `/login?next=`;
 * sin permiso → `/dashboard`. Para mostrar un 403 en lugar de redirigir, usar
 * `hasPermission` + `<Forbidden />` (como hace `admin/layout.tsx`).
 */
export async function requirePermission(
  permission: Permission,
): Promise<Session> {
  const session = await requireSession();
  if (!hasPermission(session, permission)) redirect("/dashboard");
  return session;
}
