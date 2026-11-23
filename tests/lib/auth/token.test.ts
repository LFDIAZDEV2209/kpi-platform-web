import { describe, expect, it } from "vitest";

import { EXPIRY_SKEW_MS, parseAccessToken } from "@/lib/auth/token";
import { makeJwt, nowSeconds } from "../../helpers/jwt";

const baseClaims = {
  sub: "3f0c-uuid",
  email: "ana@peoplenet.com",
  name: "Ana Pérez",
  role: ["Manager"],
  perm: ["users.read", "kpis.read"],
};

describe("parseAccessToken", () => {
  it("devuelve la sesión con claims normalizados si el token no expiró", () => {
    const exp = nowSeconds(900);
    const session = parseAccessToken(makeJwt({ ...baseClaims, exp }));

    expect(session).toEqual({
      userId: "3f0c-uuid",
      email: "ana@peoplenet.com",
      name: "Ana Pérez",
      roles: ["Manager"],
      permissions: ["users.read", "kpis.read"],
      tenantId: "",
      tenantName: "",
      expiresAt: exp * 1000,
    });
  });

  it("lee el tenant con claims cortos (tid/tname) o largos (tenantId/tenantName)", () => {
    const short = parseAccessToken(
      makeJwt({
        ...baseClaims,
        tid: "t-1",
        tname: " PeopleNet ",
        exp: nowSeconds(900),
      }),
    );
    expect(short).toMatchObject({ tenantId: "t-1", tenantName: "PeopleNet" });
    const long = parseAccessToken(
      makeJwt({
        ...baseClaims,
        tenantId: "t-2",
        tenantName: "Fombisol",
        exp: nowSeconds(900),
      }),
    );
    expect(long).toMatchObject({ tenantId: "t-2", tenantName: "Fombisol" });
  });

  it("normaliza claims multivalor enviados como string único", () => {
    const session = parseAccessToken(
      makeJwt({
        ...baseClaims,
        role: "Employee",
        perm: "profile.read",
        exp: nowSeconds(900),
      }),
    );
    expect(session?.roles).toEqual(["Employee"]);
    expect(session?.permissions).toEqual(["profile.read"]);
  });

  it("acepta tokens sin role/perm como listas vacías", () => {
    const claims = {
      sub: baseClaims.sub,
      email: baseClaims.email,
      name: baseClaims.name,
    };
    const session = parseAccessToken(
      makeJwt({ ...claims, exp: nowSeconds(900) }),
    );
    expect(session?.roles).toEqual([]);
    expect(session?.permissions).toEqual([]);
  });

  it("devuelve null si el token expiró", () => {
    expect(
      parseAccessToken(makeJwt({ ...baseClaims, exp: nowSeconds(-1) })),
    ).toBeNull();
  });

  it("trata como expirado un token dentro del margen de seguridad", () => {
    const now = Date.now();
    const exp = Math.floor((now + EXPIRY_SKEW_MS - 1000) / 1000);
    expect(parseAccessToken(makeJwt({ ...baseClaims, exp }), now)).toBeNull();
  });

  it.each([
    ["undefined", undefined],
    ["vacío", ""],
    ["no JWT", "no-es-un-jwt"],
    ["payload no JSON", "aGVhZGVy.bm8tanNvbg.firma"],
  ])("devuelve null con token %s", (_label, token) => {
    expect(parseAccessToken(token)).toBeNull();
  });

  it("devuelve null si faltan claims obligatorios (sub/exp)", () => {
    expect(
      parseAccessToken(makeJwt({ email: "x@y.com", exp: nowSeconds(900) })),
    ).toBeNull();
    expect(parseAccessToken(makeJwt({ sub: "id" }))).toBeNull();
  });
});
