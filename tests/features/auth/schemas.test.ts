import { describe, expect, it } from "vitest";
import type { z } from "zod";

import {
  loginSchema,
  passwordPolicy,
  registerFormSchema,
} from "@/features/auth/schemas";

function messages(
  result: z.ZodSafeParseResult<unknown>,
): Record<string, string> {
  if (result.success) return {};
  return Object.fromEntries(
    result.error.issues.map((issue) => [issue.path.join("."), issue.message]),
  );
}

describe("loginSchema", () => {
  it("acepta credenciales válidas y recorta el correo", () => {
    const result = loginSchema.safeParse({
      email: "  ana@peoplenet.com ",
      password: "x",
    });
    expect(result.success).toBe(true);
    expect(result.data?.email).toBe("ana@peoplenet.com");
  });

  it("exige correo válido y contraseña", () => {
    const result = loginSchema.safeParse({ email: "ana", password: "" });
    expect(messages(result)).toEqual({
      email: "Ingresa un correo electrónico válido",
      password: "Ingresa tu contraseña",
    });
  });

  it("indica correo vacío con mensaje específico", () => {
    expect(
      messages(loginSchema.safeParse({ email: "", password: "x" })).email,
    ).toBe("Ingresa tu correo electrónico");
  });
});

describe("passwordPolicy", () => {
  it.each(["Str0ng!Pass", "N3w!Passw0rd"])("acepta %s", (value) => {
    expect(passwordPolicy.safeParse(value).success).toBe(true);
  });

  it.each([
    ["corta", "S0!a", "Mínimo 10 caracteres"],
    ["sin mayúscula", "str0ng!pass", "Incluye al menos una mayúscula"],
    ["sin número", "Strong!Pass", "Incluye al menos un número"],
    ["sin símbolo", "Str0ngPass", "Incluye al menos un símbolo"],
  ])("rechaza contraseña %s", (_label, value, message) => {
    const result = passwordPolicy.safeParse(value);
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.message)).toContain(
      message,
    );
  });
});

describe("registerFormSchema", () => {
  const valid = {
    firstName: "Ana",
    lastName: "Pérez",
    email: "ana@peoplenet.com",
    password: "Str0ng!Pass",
    confirmPassword: "Str0ng!Pass",
    acceptTerms: true,
  };

  it("acepta un registro válido", () => {
    expect(registerFormSchema.safeParse(valid).success).toBe(true);
  });

  it("exige que las contraseñas coincidan", () => {
    const result = registerFormSchema.safeParse({
      ...valid,
      confirmPassword: "Otra!Pass1",
    });
    expect(messages(result).confirmPassword).toBe(
      "Las contraseñas no coinciden",
    );
  });

  it("exige aceptar términos", () => {
    const result = registerFormSchema.safeParse({
      ...valid,
      acceptTerms: false,
    });
    expect(messages(result).acceptTerms).toBe(
      "Debes aceptar los términos y el aviso de privacidad",
    );
  });

  it("exige nombre y apellido", () => {
    const result = registerFormSchema.safeParse({
      ...valid,
      firstName: " ",
      lastName: "",
    });
    expect(messages(result)).toMatchObject({
      firstName: "Ingresa tu nombre",
      lastName: "Ingresa tu apellido",
    });
  });
});
