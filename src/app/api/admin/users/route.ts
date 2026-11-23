import { NextResponse } from "next/server";

import { ADMIN_API } from "@/lib/admin/api";
import { apiFetch } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { withAdmin } from "@/lib/bff/admin";
import { NO_STORE, parseJsonBody } from "@/lib/bff/http";
import {
  createUserSchema,
  userSearchQuerySchema,
} from "@/features/admin/schemas";
import { createdUserSchema, usersPageSchema } from "@/types/admin";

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

/**
 * GET /api/admin/users?search&page&pageSize — búsqueda para el selector de destinatarios del
 * compositor de correos (`users.read`). Solo usuarios activos.
 */
export async function GET(request: Request) {
  return withAdmin(request, PERMISSIONS.usersRead, async ({ token }) => {
    const url = new URL(request.url);
    const query = userSearchQuerySchema.parse({
      search: url.searchParams.get("search") ?? undefined,
      page: url.searchParams.get("page") ?? undefined,
      pageSize: url.searchParams.get("pageSize") ?? undefined,
    });
    const qs = new URLSearchParams({
      page: String(query.page),
      pageSize: String(query.pageSize),
      isActive: "true",
    });
    if (query.search) qs.set("search", query.search);
    const page = await apiFetch(`${ADMIN_API}/users?${qs.toString()}`, {
      token,
      schema: usersPageSchema,
    });
    return NextResponse.json(page, { headers: NO_STORE });
  });
}
