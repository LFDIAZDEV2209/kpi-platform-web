import { describe, expect, it } from "vitest";

import {
  createUserSchema,
  toApiUsersParams,
  updateRolesSchema,
  userIdSchema,
  usersQuerySchema,
} from "@/features/admin/schemas";

describe("createUserSchema", () => {
  const valid = {
    email: " nuevo@peoplenet.com ",
    firstName: "Ana",
    lastName: "Pérez",
    roles: ["Manager", "Manager"],
  };

  it("acepta un alta válida, recorta y deduplica roles", () => {
    const result = createUserSchema.safeParse(valid);
    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      email: "nuevo@peoplenet.com",
      firstName: "Ana",
      lastName: "Pérez",
      roles: ["Manager"],
    });
  });

  it("exige al menos un rol y correo válido", () => {
    const result = createUserSchema.safeParse({
      ...valid,
      email: "x",
      roles: [],
    });
    const messages = Object.fromEntries(
      (result.error?.issues ?? []).map((issue) => [
        issue.path.join("."),
        issue.message,
      ]),
    );
    expect(messages).toMatchObject({
      email: "Ingresa un correo electrónico válido",
      roles: "Selecciona al menos un rol",
    });
  });
});

describe("updateRolesSchema", () => {
  it("rechaza lista vacía", () => {
    expect(updateRolesSchema.safeParse({ roles: [] }).success).toBe(false);
    expect(updateRolesSchema.safeParse({ roles: ["Employee"] }).success).toBe(
      true,
    );
  });
});

describe("userIdSchema", () => {
  it.each(["3f0c-uuid", "u-admin", "0a1B"])("acepta %s", (value) => {
    expect(userIdSchema.safeParse(value).success).toBe(true);
  });

  it.each(["", "../roles", "a/b", "a?b=1", "x".repeat(65)])(
    "rechaza %s",
    (value) => {
      expect(userIdSchema.safeParse(value).success).toBe(false);
    },
  );
});

describe("usersQuerySchema", () => {
  it("aplica defaults con query vacía", () => {
    expect(usersQuerySchema.parse({})).toEqual({
      page: 1,
      pageSize: 20,
      search: "",
      role: "",
      status: "all",
    });
  });

  it("tolera valores inválidos editados a mano en la URL", () => {
    expect(
      usersQuerySchema.parse({
        page: "-3",
        pageSize: "999",
        status: "borrado",
        search: "  ana ",
      }),
    ).toEqual({
      page: 1,
      pageSize: 20,
      search: "ana",
      role: "",
      status: "all",
    });
  });

  it("convierte la query a parámetros del API (isActive)", () => {
    const params = toApiUsersParams(
      usersQuerySchema.parse({
        page: "2",
        pageSize: "50",
        search: "ana",
        role: "Manager",
        status: "inactive",
      }),
    );
    expect(Object.fromEntries(params)).toEqual({
      page: "2",
      pageSize: "50",
      search: "ana",
      role: "Manager",
      isActive: "false",
    });
    expect(toApiUsersParams(usersQuerySchema.parse({})).has("isActive")).toBe(
      false,
    );
  });
});
