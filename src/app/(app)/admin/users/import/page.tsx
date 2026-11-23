import type { Metadata } from "next";

import { Forbidden } from "@/components/layout/forbidden";
import { PageHeader } from "@/components/layout/page-header";
import { ImportWorkspace } from "@/features/admin/components/import-workspace";
import { userIdSchema } from "@/features/admin/schemas";
import { PERMISSIONS, hasPermission } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/auth/session";
import { firstParam, type SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Importar usuarios" };

export default async function ImportUsersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await requireSession();
  if (!hasPermission(session, PERMISSIONS.usersImport)) {
    return <Forbidden permission={PERMISSIONS.usersImport} />;
  }

  const job = userIdSchema.safeParse(firstParam((await searchParams).job));

  return (
    <>
      <PageHeader
        eyebrow="Administración"
        title="Importar usuarios"
        description="Da de alta muchas personas a la vez desde un archivo CSV. Cada persona recibirá su invitación por correo."
      />
      <ImportWorkspace jobId={job.success ? job.data : null} />
    </>
  );
}
