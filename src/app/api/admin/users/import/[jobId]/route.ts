import { NextResponse } from "next/server";

import { ADMIN_API } from "@/lib/admin/api";
import { apiFetch } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { withAdmin } from "@/lib/bff/admin";
import { NO_STORE, invalidUserId } from "@/lib/bff/http";
import { userIdSchema } from "@/features/admin/schemas";
import { importJobSchema } from "@/types/admin";

/** GET /api/admin/users/import/[jobId] — estado y contadores del job (`users.import`). */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  return withAdmin(request, PERMISSIONS.usersImport, async ({ token }) => {
    const jobId = userIdSchema.safeParse((await params).jobId);
    if (!jobId.success) return invalidUserId();
    const job = await apiFetch(
      `${ADMIN_API}/users/import/${encodeURIComponent(jobId.data)}`,
      {
        token,
        schema: importJobSchema,
      },
    );
    return NextResponse.json(job, { headers: NO_STORE });
  });
}
