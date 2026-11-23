import type { BrowserContext } from "@playwright/test";

import { makeJwt, nowSeconds } from "../../tests/helpers/jwt";

/** URL base de la app en e2e (ver playwright.config.ts). */
export const BASE_URL = `http://localhost:${process.env.E2E_PORT ?? 3100}`;

type Persona = {
  sub: string;
  email: string;
  name: string;
  role: string[];
  perm: string[];
  tid?: string;
  tname?: string;
};

export const PERSONAS = {
  admin: {
    sub: "u-admin",
    email: "ana.perez@peoplenet.com",
    name: "Ana Pérez",
    role: ["Administrator"],
    perm: ["*"],
    tid: "t-peoplenet",
    tname: "PeopleNet",
  },
  employee: {
    sub: "u-pending",
    email: "maria.lopez@peoplenet.com",
    name: "María López",
    role: ["Employee"],
    perm: ["profile.read", "profile.update"],
    tid: "t-peoplenet",
    tname: "PeopleNet",
  },
} satisfies Record<string, Persona>;

/**
 * Deja una cookie `kpi_at` con un JWT de prueba. El BFF solo decodifica y comprueba `exp`;
 * la firma la valida el API real, que en e2e es el mock.
 */
export async function signIn(
  context: BrowserContext,
  persona: Persona = PERSONAS.employee,
) {
  await context.addCookies([
    {
      name: "kpi_at",
      value: makeJwt({ ...persona, exp: nowSeconds(900) }),
      url: BASE_URL,
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}
