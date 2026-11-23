import { ADMIN_API } from "@/lib/admin/api";
import { apiSend } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { emptyResponse, withAdmin } from "@/lib/bff/admin";
import { invalidUserId, parseJsonBody } from "@/lib/bff/http";
import { updateRolesSchema, userIdSchema } from "@/features/admin/schemas";

/** PUT /api/admin/users/[id]/roles — reemplaza los roles del usuario (`users.write`). */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAdmin(request, PERMISSIONS.usersWrite, async ({ token }) => {
    const id = userIdSchema.safeParse((await params).id);
    if (!id.success) return invalidUserId();
    const body = await parseJsonBody(request, updateRolesSchema);
    if (!body.ok) return body.response;
    await apiSend(`${ADMIN_API}/users/${encodeURIComponent(id.data)}/roles`, {
      method: "PUT",
      token,
      body: body.data,
    });
    return emptyResponse(204);
  });
}
