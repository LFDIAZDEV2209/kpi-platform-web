import { describe, expect, it } from "vitest";

import {
  SESSION_END_MESSAGES,
  loginUrlFor,
  parseSessionEndReason,
} from "@/lib/auth/reasons";

describe("parseSessionEndReason", () => {
  it.each(["idle", "expired", "logout"] as const)("acepta %s", (reason) => {
    expect(parseSessionEndReason(reason)).toBe(reason);
    expect(SESSION_END_MESSAGES[reason].title.length).toBeGreaterThan(0);
  });

  it.each([undefined, "", "hack", "IDLE"])("ignora %s", (value) => {
    expect(parseSessionEndReason(value)).toBeNull();
  });
});

describe("loginUrlFor", () => {
  it("conserva next interno para idle y expired", () => {
    expect(loginUrlFor("idle", "/admin/users?page=2")).toBe(
      "/login?reason=idle&next=%2Fadmin%2Fusers%3Fpage%3D2",
    );
    expect(loginUrlFor("expired", "/dashboard")).toBe(
      "/login?reason=expired&next=%2Fdashboard",
    );
  });

  it("descarta next externo y no lo usa en logout", () => {
    expect(loginUrlFor("expired", "//evil.com")).toBe("/login?reason=expired");
    expect(loginUrlFor("logout", "/dashboard")).toBe("/login?reason=logout");
  });
});
