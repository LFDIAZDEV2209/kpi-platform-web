import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Forbidden } from "@/components/layout/forbidden";
import { QueryProvider } from "@/components/providers/query-provider";
import { PERMISSIONS, hasPermission } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: { default: "Administración", template: "%s · Administración" },
};

/**
 * Área de administración: exige `users.read`. Sin permiso se renderiza un 403 en lugar de
 * redirigir, para que la persona entienda qué ocurre. El API vuelve a autorizar cada llamada.
 */
export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireSession();
  if (!hasPermission(session, PERMISSIONS.usersRead)) {
    return <Forbidden permission={PERMISSIONS.usersRead} />;
  }
  return <QueryProvider>{children}</QueryProvider>;
}
