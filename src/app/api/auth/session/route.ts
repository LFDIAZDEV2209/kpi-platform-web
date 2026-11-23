import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { AUTH_API } from "@/lib/auth/refresh";
import { getSessionTokens } from "@/lib/auth/session";
import {
  NO_STORE,
  toErrorResponse,
  toSessionUser,
  unauthenticated,
} from "@/lib/bff/http";
import { apiUserSchema } from "@/types/api";

/** GET /api/auth/session — usuario actual desde `/me`, o 401 si no hay sesión válida. */
export async function GET() {
  const { accessToken } = await getSessionTokens();
  if (!accessToken) return unauthenticated();

  try {
    const user = await apiFetch(`${AUTH_API}/me`, {
      token: accessToken,
      schema: apiUserSchema,
    });
    return NextResponse.json(
      { user: toSessionUser(user) },
      { headers: NO_STORE },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 401)
      return unauthenticated();
    return toErrorResponse(error);
  }
}
