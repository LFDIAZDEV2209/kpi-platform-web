import { afterEach, describe, expect, it, vi } from "vitest";

import { refreshSession } from "@/lib/auth/refresh";

const tokenBody = {
  accessToken: "at",
  expiresIn: 900,
  refreshToken: "rt-2",
  user: {
    id: "u1",
    email: "ana@peoplenet.com",
    firstName: "Ana",
    lastName: "Pérez",
    roles: ["Employee"],
    permissions: ["profile.read"],
  },
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("refreshSession", () => {
  it("deduplica refrescos concurrentes con el mismo refresh token", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => Response.json(tokenBody));

    const [a, b] = await Promise.all([
      refreshSession("rt-1"),
      refreshSession("rt-1"),
    ]);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
    expect(a.refreshToken).toBe("rt-2");
  });

  it("no cachea fallos: un nuevo intento vuelve a llamar al API", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () =>
        Response.json({ title: "x", code: "invalid_token" }, { status: 401 }),
      );

    await expect(refreshSession("rt-bad")).rejects.toMatchObject({
      code: "invalid_token",
    });
    await expect(refreshSession("rt-bad")).rejects.toMatchObject({
      code: "invalid_token",
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
