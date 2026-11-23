import type { Metadata } from "next";

import { Forbidden } from "@/components/layout/forbidden";
import { PageHeader } from "@/components/layout/page-header";
import { NotificationComposer } from "@/features/admin/components/notification-composer";
import { userIdSchema } from "@/features/admin/schemas";
import { listRoles } from "@/lib/admin/api";
import { PERMISSIONS, hasPermission } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/auth/session";
import { firstParam, type SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Correos masivos" };

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await requireSession();
  if (!hasPermission(session, PERMISSIONS.notificationsSend)) {
    return <Forbidden permission={PERMISSIONS.notificationsSend} />;
  }

  const [roles, params] = await Promise.all([listRoles(), searchParams]);
  const batch = userIdSchema.safeParse(firstParam(params.batch));

  return (
    <>
      <PageHeader
        eyebrow="Administración"
        title="Correos masivos"
        description="Envía un aviso por correo a un rol completo o a una selección de hasta 1,000 personas."
      />
      <NotificationComposer
        roles={roles}
        batchId={batch.success ? batch.data : null}
      />
    </>
  );
}
