import { NextResponse } from "next/server";

import { ADMIN_API } from "@/lib/admin/api";
import { apiFetch } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { withAdmin } from "@/lib/bff/admin";
import { parseJsonBody } from "@/lib/bff/http";
import { bulkNotificationSchema } from "@/features/admin/schemas";
import { bulkAcceptedSchema } from "@/types/admin";

/**
 * POST /api/admin/notifications/bulk — encola un correo de texto plano para un rol o hasta
 * 1,000 usuarios (`notifications.send`). Rechaza HTML. Responde `202 { batchId, queued }`.
 */
export async function POST(request: Request) {
  return withAdmin(
    request,
    PERMISSIONS.notificationsSend,
    async ({ token }) => {
      const body = await parseJsonBody(request, bulkNotificationSchema);
      if (!body.ok) return body.response;
      const result = await apiFetch(`${ADMIN_API}/notifications/bulk`, {
        method: "POST",
        token,
        body: body.data,
        schema: bulkAcceptedSchema,
      });
      return NextResponse.json(result, { status: 202 });
    },
  );
}
