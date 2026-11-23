import { NextResponse } from "next/server";

import { ADMIN_API } from "@/lib/admin/api";
import { apiFetch } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { withAdmin } from "@/lib/bff/admin";
import { NO_STORE } from "@/lib/bff/http";
import {
  accessRequestsQuerySchema,
  toApiAccessRequestParams,
} from "@/features/admin/schemas";
import { accessRequestsPageSchema } from "@/types/admin";

/** GET /api/admin/access-requests?status&page — cola de solicitudes (`users.write`). */
export async function GET(request: Request) {
  return withAdmin(request, PERMISSIONS.usersWrite, async ({ token }) => {
    const url = new URL(request.url);
    const query = accessRequestsQuerySchema.parse({
      status: url.searchParams.get("status") ?? undefined,
      page: url.searchParams.get("page") ?? undefined,
    });
    const page = await apiFetch(
      `${ADMIN_API}/access-requests?${toApiAccessRequestParams(query).toString()}`,
      { token, schema: accessRequestsPageSchema },
    );
    return NextResponse.json(page, { headers: NO_STORE });
  });
}
