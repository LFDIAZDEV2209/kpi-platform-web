import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  SEARCH_DEBOUNCE_MS,
  UsersFilters,
} from "@/features/admin/components/users-filters";

const replace = vi.fn();
let currentSearch = "role=Manager&page=3";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/admin/users",
  useSearchParams: () => new URLSearchParams(currentSearch),
}));

const roles = [
  { name: "Administrator", permissions: ["*"] },
  { name: "Manager", permissions: ["users.read"] },
];

beforeEach(() => {
  vi.useFakeTimers();
  replace.mockReset();
  currentSearch = "role=Manager&page=3";
});

afterEach(() => {
  vi.useRealTimers();
});

describe("UsersFilters", () => {
  it("expone controles etiquetados dentro de un landmark de búsqueda", () => {
    render(
      <UsersFilters
        roles={roles}
        query={{ search: "", role: "Manager", status: "all" }}
      />,
    );
    expect(
      screen.getByRole("search", { name: "Filtrar usuarios" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", { name: "Buscar por nombre o correo" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Rol" })).toHaveTextContent(
      "Manager",
    );
    expect(screen.getByRole("combobox", { name: "Estado" })).toHaveTextContent(
      "Todos los estados",
    );
  });

  it("espera al debounce, conserva filtros y vuelve a la página 1", () => {
    render(
      <UsersFilters
        roles={roles}
        query={{ search: "", role: "Manager", status: "all" }}
      />,
    );
    const input = screen.getByRole("searchbox", {
      name: "Buscar por nombre o correo",
    });

    fireEvent.change(input, { target: { value: "an" } });
    fireEvent.change(input, { target: { value: "ana" } });
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1));
    expect(replace).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith(
      "/admin/users?role=Manager&search=ana",
      { scroll: false },
    );
  });

  it("limpia todos los filtros", () => {
    currentSearch = "search=ana&role=Manager&status=active";
    render(
      <UsersFilters
        roles={roles}
        query={{ search: "ana", role: "Manager", status: "active" }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));

    expect(replace).toHaveBeenCalledWith("/admin/users", { scroll: false });
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 2));
    expect(replace).toHaveBeenCalledTimes(1);
  });
});
