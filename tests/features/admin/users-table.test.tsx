import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { UsersTable } from "@/features/admin/components/users-table";
import type { Role, UserSummary } from "@/types/admin";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn(), push: vi.fn() }),
}));

const roles: Role[] = [
  { name: "Administrator", permissions: ["*"] },
  { name: "Employee", permissions: ["profile.read"] },
];

const users: UserSummary[] = [
  {
    id: "u1",
    email: "ana@peoplenet.com",
    firstName: "Ana",
    lastName: "Pérez",
    roles: ["Administrator"],
    isActive: true,
    emailConfirmed: true,
    lockoutEnd: null,
    createdAt: "2026-01-15T16:00:00Z",
  },
  {
    id: "u2",
    email: "jorge@peoplenet.com",
    firstName: "Jorge",
    lastName: "Ruiz",
    roles: [],
    isActive: false,
    emailConfirmed: true,
    lockoutEnd: null,
    createdAt: "2025-11-05T16:00:00Z",
  },
  {
    id: "u3",
    email: "bloq@peoplenet.com",
    firstName: "Bea",
    lastName: "Mora",
    roles: ["Employee"],
    isActive: true,
    emailConfirmed: true,
    lockoutEnd: "2999-01-01T00:00:00Z",
    createdAt: "2026-02-01T16:00:00Z",
  },
];

describe("UsersTable", () => {
  it("renderiza una tabla accesible con caption, cabeceras y una fila por usuario", () => {
    render(
      <UsersTable
        users={users}
        roles={roles}
        canWrite
        currentUserId="u1"
        caption="Usuarios, página 1 de 1"
      />,
    );
    const table = screen.getByRole("table", {
      name: "Usuarios, página 1 de 1",
    });
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((cell) => cell.textContent);
    expect(headers).toEqual([
      "Usuario",
      "Roles",
      "Estado",
      "Creado",
      "Acciones",
    ]);
    expect(within(table).getAllByRole("row")).toHaveLength(users.length + 1);
  });

  it("muestra estado con texto (no solo color) y marca a la persona actual", () => {
    render(
      <UsersTable
        users={users}
        roles={roles}
        canWrite
        currentUserId="u1"
        caption="t"
      />,
    );
    const [, first, second, third] = screen.getAllByRole("row");
    expect(first).toHaveTextContent("(tú)");
    expect(first).toHaveTextContent("Activo");
    expect(second).toHaveTextContent("Inactivo");
    expect(second).toHaveTextContent("Sin rol");
    expect(third).toHaveTextContent("Bloqueado");
  });

  it("ofrece acciones con nombre accesible solo con users.write", () => {
    const { rerender } = render(
      <UsersTable
        users={users}
        roles={roles}
        canWrite
        currentUserId="u1"
        caption="t"
      />,
    );
    expect(
      screen.getByRole("button", { name: "Acciones para Jorge Ruiz" }),
    ).toBeInTheDocument();

    rerender(
      <UsersTable
        users={users}
        roles={roles}
        canWrite={false}
        currentUserId="u1"
        caption="t"
      />,
    );
    expect(
      screen.queryByRole("button", { name: /Acciones para/ }),
    ).not.toBeInTheDocument();
  });
});
