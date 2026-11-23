export const dynamic = "force-dynamic";

/**
 * Liveness para ALB/ECS. No toca base de datos ni servicios externos:
 * si el proceso puede responder HTTP, el contenedor está vivo.
 */
export function GET() {
  return Response.json(
    { status: "ok" },
    { headers: { "cache-control": "no-store" } },
  );
}
