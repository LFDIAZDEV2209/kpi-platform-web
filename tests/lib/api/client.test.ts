import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { ApiError, apiFetch, apiSend } from "@/lib/api/client";

function jsonResponse(
  status: number,
  body: unknown,
  contentType = "application/problem+json",
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": contentType },
  });
}

function mockFetch(implementation: () => Promise<Response>) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(implementation);
}

async function captureError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Se esperaba un ApiError");
}

const okSchema = z.object({ ok: z.boolean() });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("apiFetch", () => {
  it("llama al API con base URL, bearer, no-store y timeout; valida la respuesta", async () => {
    const fetchSpy = mockFetch(async () =>
      jsonResponse(200, { ok: true }, "application/json"),
    );

    const result = await apiFetch("/api/v1/auth/me", {
      token: "tkn",
      schema: okSchema,
    });

    expect(result).toEqual({ ok: true });
    const [url, init] = fetchSpy.mock.calls[0] ?? [];
    expect(url).toBe("http://api.test/api/v1/auth/me");
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe("Bearer tkn");
    expect(init?.cache).toBe("no-store");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("normaliza ProblemDetails con extensions.code y errores por campo", async () => {
    mockFetch(async () =>
      jsonResponse(400, {
        type: "https://tools.ietf.org/html/rfc9110#section-15.5.1",
        title: "One or more validation errors occurred.",
        status: 400,
        detail: "Detalle interno que no debe mostrarse",
        extensions: { code: "validation_error" },
        errors: { Email: ["Formato inválido"], "$.password": ["Muy corta"] },
      }),
    );

    const error = await captureError(
      apiFetch("/api/v1/auth/register", {
        method: "POST",
        body: {},
        schema: okSchema,
      }),
    );

    expect(error.status).toBe(400);
    expect(error.code).toBe("validation_error");
    expect(error.title).toBe("One or more validation errors occurred.");
    expect(error.detail).toBe("Detalle interno que no debe mostrarse");
    expect(error.fields).toEqual({
      email: ["Formato inválido"],
      password: ["Muy corta"],
    });
  });

  it("acepta code aplanado en la raíz (serializador de ASP.NET)", async () => {
    mockFetch(async () =>
      jsonResponse(423, {
        title: "Locked",
        status: 423,
        code: "account_locked",
      }),
    );
    const error = await captureError(apiFetch("/x", { schema: okSchema }));
    expect(error.code).toBe("account_locked");
  });

  it("deriva el code del status si falta o es desconocido", async () => {
    mockFetch(async () =>
      jsonResponse(429, { title: "Too many", code: "algo_nuevo" }),
    );
    const error = await captureError(apiFetch("/x", { schema: okSchema }));
    expect(error.code).toBe("rate_limited");
  });

  it("tolera cuerpos no JSON", async () => {
    mockFetch(
      async () => new Response("<html>Bad gateway</html>", { status: 502 }),
    );
    const error = await captureError(apiFetch("/x", { schema: okSchema }));
    expect(error.status).toBe(502);
    expect(error.code).toBe("unknown_error");
  });

  it("mapea fallos de red a network_error (503)", async () => {
    mockFetch(async () => {
      throw new TypeError("fetch failed");
    });
    const error = await captureError(apiFetch("/x", { schema: okSchema }));
    expect(error).toMatchObject({ status: 503, code: "network_error" });
  });

  it("mapea timeouts a timeout (504)", async () => {
    mockFetch(async () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    const error = await captureError(apiFetch("/x", { schema: okSchema }));
    expect(error).toMatchObject({ status: 504, code: "timeout" });
  });

  it("rechaza respuestas 2xx que no cumplen el contrato", async () => {
    mockFetch(async () =>
      jsonResponse(200, { inesperado: 1 }, "application/json"),
    );
    const error = await captureError(apiFetch("/x", { schema: okSchema }));
    expect(error).toMatchObject({ status: 502, code: "unknown_error" });
  });
});

describe("apiSend", () => {
  it("resuelve en 204 sin cuerpo y envía JSON por POST", async () => {
    const fetchSpy = mockFetch(async () => new Response(null, { status: 204 }));
    await expect(
      apiSend("/api/v1/auth/logout", { body: { refreshToken: "r" } }),
    ).resolves.toBeUndefined();
    const [, init] = fetchSpy.mock.calls[0] ?? [];
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe(JSON.stringify({ refreshToken: "r" }));
  });
});
