import { apiSend } from "@/lib/api/client";
import { AUTH_API } from "@/lib/auth/refresh";
import { NO_STORE, invalidUserId } from "@/lib/bff/http";
import { withSession } from "@/lib/bff/session-guard";
import { userIdSchema } from "@/features/admin/schemas";

/** DELETE /api/auth/sessions/[id] — revoca una sesión concreta de la cuenta. */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withSession(request, async ({ token }) => {
    const id = userIdSchema.safeParse((await params).id);
    if (!id.success) return invalidUserId();
    await apiSend(`${AUTH_API}/sessions/${encodeURIComponent(id.data)}`, {
      method: "DELETE",
      token,
    });
    return new Response(null, { status: 204, headers: NO_STORE });
  });
}
