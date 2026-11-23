import { redirect } from "next/navigation";

import { adminCapabilities } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/auth/session";

/** `/admin` no tiene contenido propio: entra a la primera sección permitida. */
export default async function AdminIndexPage() {
  const session = await requireSession();
  const capabilities = adminCapabilities(session);
  if (capabilities.canReadUsers || capabilities.canWriteUsers) {
    redirect("/admin/users");
  }
  if (capabilities.canImportUsers) {
    redirect("/admin/users/import");
  }
  if (capabilities.canSendNotifications) {
    redirect("/admin/notifications");
  }
  redirect("/dashboard");
}
