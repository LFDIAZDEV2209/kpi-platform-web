import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";
import { AUTH_API } from "@/lib/auth/refresh";
import {
  NO_STORE,
  csrfRejected,
  isSameOriginRequest,
  parseJsonBody,
  toErrorResponse,
} from "@/lib/bff/http";
import { accessRequestSchema } from "@/features/auth/schemas";
import { accessRequestAcceptedSchema } from "@/types/api";

/**
 * POST /api/auth/access-requests — solicitud de acceso anónima (sin sesión). CSRF por origen,
 * validación Zod y reenvío al API. Responde 202 `{ status: "received" }` exista o no el correo.
 */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return csrfRejected();

  const body = await parseJsonBody(request, accessRequestSchema);
  if (!body.ok) return body.response;

  try {
    const result = await apiFetch(`${AUTH_API}/access-requests`, {
      method: "POST",
      body: body.data,
      schema: accessRequestAcceptedSchema,
    });
    return NextResponse.json(result, { status: 202, headers: NO_STORE });
  } catch (error) {
    return toErrorResponse(error);
  }
}
