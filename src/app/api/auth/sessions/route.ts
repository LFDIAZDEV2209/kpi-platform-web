import { NextResponse } from "next/server";

import { apiFetch, apiSend } from "@/lib/api/client";
import { AUTH_API } from "@/lib/auth/refresh";
import { NO_STORE } from "@/lib/bff/http";
import { withSession } from "@/lib/bff/session-guard";
import { authSessionsSchema } from "@/types/sessions";

/** GET /api/auth/sessions — sesiones activas de la cuenta. */
export async function GET(request: Request) {
  return withSession(request, async ({ token }) => {
    const sessions = await apiFetch(`${AUTH_API}/sessions`, {
      token,
      schema: authSessionsSchema,
    });
    return NextResponse.json(sessions, { headers: NO_STORE });
  });
}

/** DELETE /api/auth/sessions — cierra todas las sesiones excepto la actual. */
export async function DELETE(request: Request) {
  return withSession(request, async ({ token }) => {
    await apiSend(`${AUTH_API}/sessions`, { method: "DELETE", token });
    return new Response(null, { status: 204, headers: NO_STORE });
  });
}
