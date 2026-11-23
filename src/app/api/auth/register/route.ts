import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";
import { AUTH_API } from "@/lib/auth/refresh";
import {
  csrfRejected,
  isSameOriginRequest,
  parseJsonBody,
  toErrorResponse,
} from "@/lib/bff/http";
import { registerRequestSchema } from "@/features/auth/schemas";
import { registerResponseSchema } from "@/types/api";

/** POST /api/auth/register — crea la cuenta. No inicia sesión: el usuario confirma su correo. */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return csrfRejected();

  const body = await parseJsonBody(request, registerRequestSchema);
  if (!body.ok) return body.response;

  try {
    const result = await apiFetch(`${AUTH_API}/register`, {
      method: "POST",
      body: body.data,
      schema: registerResponseSchema,
    });
    return NextResponse.json({ userId: result.userId }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
