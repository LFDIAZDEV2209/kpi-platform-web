import { NextResponse } from "next/server";

import { ADMIN_API } from "@/lib/admin/api";
import { apiFetch } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { withAdmin } from "@/lib/bff/admin";
import { NO_STORE, invalidUserId } from "@/lib/bff/http";
import {
  importErrorsQuerySchema,
  userIdSchema,
} from "@/features/admin/schemas";
import { importErrorsPageSchema } from "@/types/admin";

/** GET /api/admin/users/import/[jobId]/errors?page&pageSize — filas con error, paginadas. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  return withAdmin(request, PERMISSIONS.usersImport, async ({ token }) => {
    const jobId = userIdSchema.safeParse((await params).jobId);
    if (!jobId.success) return invalidUserId();
    const url = new URL(request.url);
    const query = importErrorsQuerySchema.parse({
      page: url.searchParams.get("page") ?? undefined,
      pageSize: url.searchParams.get("pageSize") ?? undefined,
    });
    const qs = new URLSearchParams({
      page: String(query.page),
      pageSize: String(query.pageSize),
    });
    const page = await apiFetch(
      `${ADMIN_API}/users/import/${encodeURIComponent(jobId.data)}/errors?${qs.toString()}`,
      { token, schema: importErrorsPageSchema },
    );
    return NextResponse.json(page, { headers: NO_STORE });
  });
}
