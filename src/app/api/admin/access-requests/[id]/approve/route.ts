import { NextResponse } from "next/server";

import { ADMIN_API } from "@/lib/admin/api";
import { apiFetch } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { withAdmin } from "@/lib/bff/admin";
import { invalidUserId, parseJsonBody } from "@/lib/bff/http";
import {
  approveAccessRequestSchema,
  userIdSchema,
} from "@/features/admin/schemas";
import { approvedAccessRequestSchema } from "@/types/admin";

/**
 * POST /api/admin/access-requests/[id]/approve — aprueba y crea la cuenta (`users.write`).
 * El API envía la invitación por correo. Responde `200 { userId }`.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAdmin(request, PERMISSIONS.usersWrite, async ({ token }) => {
    const id = userIdSchema.safeParse((await params).id);
    if (!id.success) return invalidUserId();
    const body = await parseJsonBody(request, approveAccessRequestSchema);
    if (!body.ok) return body.response;
    const result = await apiFetch(
      `${ADMIN_API}/access-requests/${encodeURIComponent(id.data)}/approve`,
      {
        method: "POST",
        token,
        body: body.data,
        schema: approvedAccessRequestSchema,
      },
    );
    return NextResponse.json(result);
  });
}
