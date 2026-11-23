import { apiSend } from "@/lib/api/client";
import { AUTH_API } from "@/lib/auth/refresh";
import { getSessionTokens } from "@/lib/auth/session";
import { parseAccessToken } from "@/lib/auth/token";
import {
  csrfRejected,
  isSameOriginRequest,
  parseJsonBody,
  toErrorResponse,
  unauthenticated,
} from "@/lib/bff/http";
import { changePasswordRequestSchema } from "@/features/auth/schemas";

/**
 * POST /api/auth/change-password — requiere sesión. Si el access expiró responde 401 y el
 * cliente renueva vía `/api/auth/refresh` y reintenta una vez.
 */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return csrfRejected();

  const { accessToken } = await getSessionTokens();
  if (!accessToken || !parseAccessToken(accessToken)) return unauthenticated();

  const body = await parseJsonBody(request, changePasswordRequestSchema);
  if (!body.ok) return body.response;

  try {
    await apiSend(`${AUTH_API}/change-password`, {
      token: accessToken,
      body: body.data,
    });
    return new Response(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
