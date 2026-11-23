import { NextResponse } from "next/server";

import { ADMIN_API } from "@/lib/admin/api";
import { apiFetch } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { withAdmin } from "@/lib/bff/admin";
import { parseJsonBody } from "@/lib/bff/http";
import { createUserSchema } from "@/features/admin/schemas";
import { createdUserSchema } from "@/types/admin";

/** POST /api/admin/users — crea un usuario (`users.write`). El API envía la invitación. */
export async function POST(request: Request) {
  return withAdmin(request, PERMISSIONS.usersWrite, async ({ token }) => {
    const body = await parseJsonBody(request, createUserSchema);
    if (!body.ok) return body.response;
    const result = await apiFetch(`${ADMIN_API}/users`, {
      method: "POST",
      token,
      body: body.data,
      schema: createdUserSchema,
    });
    return NextResponse.json({ userId: result.userId }, { status: 201 });
  });
}
