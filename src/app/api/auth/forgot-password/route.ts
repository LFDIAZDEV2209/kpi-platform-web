import { apiSend } from "@/lib/api/client";
import { AUTH_API } from "@/lib/auth/refresh";
import {
  csrfRejected,
  isSameOriginRequest,
  parseJsonBody,
  toErrorResponse,
} from "@/lib/bff/http";
import { forgotPasswordSchema } from "@/features/auth/schemas";

/** POST /api/auth/forgot-password — siempre 202 desde el API (no revela si el correo existe). */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return csrfRejected();

  const body = await parseJsonBody(request, forgotPasswordSchema);
  if (!body.ok) return body.response;

  try {
    await apiSend(`${AUTH_API}/forgot-password`, { body: body.data });
    return new Response(null, { status: 202 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
