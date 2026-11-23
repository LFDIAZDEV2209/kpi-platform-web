import { afterEach, describe, expect, it, vi } from "vitest";

import { isSameOriginRequest } from "@/lib/bff/http";

function post(headers: Record<string, string>) {
  return new Request("http://app.test/api/auth/login", {
    method: "POST",
    headers,
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isSameOriginRequest", () => {
  it("acepta Sec-Fetch-Site same-origin", () => {
    expect(isSameOriginRequest(post({ "sec-fetch-site": "same-origin" }))).toBe(
      true,
    );
  });

  it.each(["cross-site", "same-site", "none"])(
    "rechaza Sec-Fetch-Site %s",
    (value) => {
      const request = post({
        "sec-fetch-site": value,
        origin: "http://app.test",
        host: "app.test",
      });
      expect(isSameOriginRequest(request)).toBe(false);
    },
  );

  it("sin Sec-Fetch-Site, compara Origin con Host", () => {
    expect(
      isSameOriginRequest(
        post({ origin: "https://app.test", host: "app.test" }),
      ),
    ).toBe(true);
    expect(
      isSameOriginRequest(
        post({ origin: "https://evil.test", host: "app.test" }),
      ),
    ).toBe(false);
  });

  it("rechaza si no hay Origin ni Sec-Fetch-Site", () => {
    expect(isSameOriginRequest(post({ host: "app.test" }))).toBe(false);
  });

  it("permite localhost con otro puerto solo en desarrollo", () => {
    const request = () =>
      post({ origin: "http://localhost:3001", host: "localhost:3000" });
    vi.stubEnv("NODE_ENV", "production");
    expect(isSameOriginRequest(request())).toBe(false);
    vi.stubEnv("NODE_ENV", "development");
    expect(isSameOriginRequest(request())).toBe(true);
  });
});
