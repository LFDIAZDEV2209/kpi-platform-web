import { ADMIN_API } from "@/lib/admin/api";
import { apiRaw } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { withAdmin } from "@/lib/bff/admin";
import { invalidUserId } from "@/lib/bff/http";
import { userIdSchema } from "@/features/admin/schemas";

/**
 * GET /api/admin/users/import/[jobId]/errors.csv — reenvía el CSV del API como descarga.
 * El cuerpo se transmite como stream, sin cargarlo completo en memoria.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  return withAdmin(request, PERMISSIONS.usersImport, async ({ token }) => {
    const jobId = userIdSchema.safeParse((await params).jobId);
    if (!jobId.success) return invalidUserId();
    const upstream = await apiRaw(
      `${ADMIN_API}/users/import/${encodeURIComponent(jobId.data)}/errors.csv`,
      { token, accept: "text/csv", timeoutMs: 30_000 },
    );
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="errores-importacion-${jobId.data}.csv"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  });
}
