import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";
import { writeSessionCookies } from "@/lib/auth/cookies";
import { AUTH_API } from "@/lib/auth/refresh";
import {
  NO_STORE,
  csrfRejected,
  isSameOriginRequest,
  parseJsonBody,
  toErrorResponse,
  toSessionUser,
} from "@/lib/bff/http";
import { loginSchema } from "@/features/auth/schemas";
import { tokenResponseSchema } from "@/types/api";

/** POST /api/auth/login — autentica contra el API y guarda la sesión en cookies HttpOnly. */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return csrfRejected();

  const body = await parseJsonBody(request, loginSchema);
  if (!body.ok) return body.response;

  try {
    const result = await apiFetch(`${AUTH_API}/login`, {
      method: "POST",
      body: body.data,
      schema: tokenResponseSchema,
    });
    writeSessionCookies(await cookies(), result);
    return NextResponse.json(
      { user: toSessionUser(result.user) },
      { headers: NO_STORE },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}
