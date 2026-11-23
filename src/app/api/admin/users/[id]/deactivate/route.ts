import { ADMIN_API } from "@/lib/admin/api";
import { apiSend } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { emptyResponse, withAdmin } from "@/lib/bff/admin";
import { invalidUserId } from "@/lib/bff/http";
import { userIdSchema } from "@/features/admin/schemas";

/** POST /api/admin/users/[id]/deactivate — desactiva la cuenta (el API impide dejar el sistema sin administradores) (`users.write`). */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAdmin(request, PERMISSIONS.usersWrite, async ({ token }) => {
    const id = userIdSchema.safeParse((await params).id);
    if (!id.success) return invalidUserId();
    await apiSend(
      `${ADMIN_API}/users/${encodeURIComponent(id.data)}/deactivate`,
      { token },
    );
    return emptyResponse(204);
  });
}
