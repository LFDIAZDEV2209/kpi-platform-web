import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetRedirectGuard } from "@/lib/auth/client-session";
import { bffRequest } from "@/lib/bff/browser";

const navigate = vi.fn();
vi.mock("@/lib/navigation", () => ({
  hardNavigate: (url: string) => navigate(url),
  currentPathWithSearch: () => "/settings/sessions",
}));

function respond(sequence: Array<{ status: number; body?: unknown }>) {
  let call = 0;
  return vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
    const next = sequence[Math.min(call, sequence.length - 1)]!;
    call += 1;
    return next.body === undefined
      ? new Response(null, { status: next.status })
      : Response.json(next.body, { status: next.status });
  });
}

beforeEach(() => {
  navigate.mockReset();
  resetRedirectGuard();
});

afterEach(() => vi.restoreAllMocks());

describe("bffRequest · manejo global de 401", () => {
  it("renueva y reintenta una vez cuando el refresh funciona", async () => {
    const fetchSpy = respond([
      { status: 401 },
      { status: 200, body: { user: {} } },
      { status: 204 },
    ]);
    const result = await bffRequest("/api/auth/sessions", {
      method: "DELETE",
      retryOnUnauthorized: true,
    });

    expect(result.ok).toBe(true);
    expect(fetchSpy.mock.calls.map((call) => call[0])).toEqual([
      "/api/auth/sessions",
      "/api/auth/refresh",
      "/api/auth/sessions",
    ]);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("si el refresh responde 401 lleva a login con reason=expired y conserva la ruta", async () => {
    respond([
      { status: 401 },
      {
        status: 401,
        body: { title: "Expiró", status: 401, code: "session_expired" },
      },
    ]);
    const result = await bffRequest("/api/auth/sessions", {
      method: "DELETE",
      retryOnUnauthorized: true,
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: "session_expired" },
    });
    expect(navigate).toHaveBeenCalledWith(
      "/login?reason=expired&next=%2Fsettings%2Fsessions",
    );
  });

  it("varias peticiones fallidas producen una sola redirección", async () => {
    respond([{ status: 401 }]);
    await Promise.all([
      bffRequest("/a", { retryOnUnauthorized: true }),
      bffRequest("/b", { retryOnUnauthorized: true }),
    ]);
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it("no redirige en rutas sin retryOnUnauthorized (p. ej. login)", async () => {
    respond([
      {
        status: 401,
        body: { title: "x", status: 401, code: "invalid_credentials" },
      },
    ]);
    await bffRequest("/api/auth/login", { json: {} });
    expect(navigate).not.toHaveBeenCalled();
  });
});
