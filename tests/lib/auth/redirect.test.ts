import { describe, expect, it } from "vitest";

import {
  DEFAULT_AUTHENTICATED_PATH,
  loginPathFor,
  safeNextPath,
} from "@/lib/auth/redirect";

describe("safeNextPath", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/settings/profile?tab=seguridad", "/settings/profile?tab=seguridad"],
    ["/", "/"],
  ])("acepta la ruta interna %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    null,
    undefined,
    "",
    "dashboard",
    "//evil.com",
    "/\\evil.com",
    "https://evil.com",
    "javascript:alert(1)",
    "/\u0000evil",
    "/foo\\bar",
    "/\tevil",
  ])("rechaza %s y usa la ruta por defecto", (input) => {
    expect(safeNextPath(input)).toBe(DEFAULT_AUTHENTICATED_PATH);
  });
});

describe("loginPathFor", () => {
  it("codifica la ruta solicitada en ?next=", () => {
    expect(loginPathFor("/settings/profile")).toBe(
      "/login?next=%2Fsettings%2Fprofile",
    );
    expect(loginPathFor("/dashboard")).toBe("/login?next=%2Fdashboard");
  });

  it("omite next si la ruta no es segura", () => {
    expect(loginPathFor("//evil.com")).toBe("/login");
  });
});
