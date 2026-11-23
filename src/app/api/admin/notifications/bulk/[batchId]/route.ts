import { NextResponse } from "next/server";

import { ADMIN_API } from "@/lib/admin/api";
import { apiFetch } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { withAdmin } from "@/lib/bff/admin";
import { NO_STORE, invalidUserId } from "@/lib/bff/http";
import { userIdSchema } from "@/features/admin/schemas";
import { bulkBatchSchema } from "@/types/admin";

/** GET /api/admin/notifications/bulk/[batchId] — progreso del envío (`notifications.send`). */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ batchId: string }> },
) {
  return withAdmin(
    request,
    PERMISSIONS.notificationsSend,
    async ({ token }) => {
      const batchId = userIdSchema.safeParse((await params).batchId);
      if (!batchId.success) return invalidUserId();
      const batch = await apiFetch(
        `${ADMIN_API}/notifications/bulk/${encodeURIComponent(batchId.data)}`,
        { token, schema: bulkBatchSchema },
      );
      return NextResponse.json(batch, { headers: NO_STORE });
    },
  );
}
