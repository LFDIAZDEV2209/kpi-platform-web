import { ADMIN_API } from "@/lib/admin/api";
import { apiSend } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { emptyResponse, withAdmin } from "@/lib/bff/admin";
import { invalidUserId, parseJsonBody } from "@/lib/bff/http";
import {
  rejectAccessRequestSchema,
  userIdSchema,
} from "@/features/admin/schemas";

/** POST /api/admin/access-requests/[id]/reject — rechaza con motivo opcional (`users.write`). */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAdmin(request, PERMISSIONS.usersWrite, async ({ token }) => {
    const id = userIdSchema.safeParse((await params).id);
    if (!id.success) return invalidUserId();
    const body = await parseJsonBody(request, rejectAccessRequestSchema);
    if (!body.ok) return body.response;
    await apiSend(
      `${ADMIN_API}/access-requests/${encodeURIComponent(id.data)}/reject`,
      {
        token,
        body: body.data,
      },
    );
    return emptyResponse(204);
  });
}
