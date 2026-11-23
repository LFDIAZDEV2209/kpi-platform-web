import { apiSend } from "@/lib/api/client";
import { AUTH_API } from "@/lib/auth/refresh";
import {
  csrfRejected,
  isSameOriginRequest,
  parseJsonBody,
  toErrorResponse,
} from "@/lib/bff/http";
import { resetPasswordRequestSchema } from "@/features/auth/schemas";

/** POST /api/auth/reset-password — fija nueva contraseña con el token del correo. */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return csrfRejected();

  const body = await parseJsonBody(request, resetPasswordRequestSchema);
  if (!body.ok) return body.response;

  try {
    await apiSend(`${AUTH_API}/reset-password`, { body: body.data });
    return new Response(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
