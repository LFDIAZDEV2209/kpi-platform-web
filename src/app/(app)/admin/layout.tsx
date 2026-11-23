import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Forbidden } from "@/components/layout/forbidden";
import { QueryProvider } from "@/components/providers/query-provider";
import { adminCapabilities } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: { default: "Administración", template: "%s · Administración" },
};

/**
 * Área de administración: exige al menos un permiso admin. Cada página valida el suyo
 * (`users.read`, `users.import`, `notifications.send`). El API vuelve a autorizar cada llamada.
 */
export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireSession();
  const capabilities = adminCapabilities(session);
  const allowed =
    capabilities.canReadUsers ||
    capabilities.canWriteUsers ||
    capabilities.canImportUsers ||
    capabilities.canSendNotifications;
  if (!allowed) {
    return <Forbidden />;
  }
  return <QueryProvider>{children}</QueryProvider>;
}
