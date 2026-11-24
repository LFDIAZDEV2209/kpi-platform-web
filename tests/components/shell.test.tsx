import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildEntries,
  filterEntries,
  normalize,
} from "@/components/layout/command-palette";
import { Sidebar } from "@/components/layout/sidebar";
import { SidebarProvider } from "@/components/layout/sidebar-context";
import { SIDEBAR_COOKIE } from "@/lib/ui-preferences";
import { TooltipProvider } from "@/components/ui/tooltip";
import { adminCapabilities } from "@/lib/auth/permissions";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/users",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

const user = {
  name: "Ana Pérez",
  email: "ana@peoplenet.com",
  tenantName: "PeopleNet",
};

function renderSidebar(initialCollapsed = false, permissions = ["*"]) {
  return render(
    <TooltipProvider>
      <SidebarProvider initialCollapsed={initialCollapsed}>
        <Sidebar
          capabilities={adminCapabilities({ permissions })}
          user={user}
        />
      </SidebarProvider>
    </TooltipProvider>,
  );
}

// jsdom no implementa ResizeObserver (Radix Popper lo usa para medir el menú anclado).
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", ResizeObserverStub);

afterEach(() => {
  document.cookie = `${SIDEBAR_COOKIE}=; Max-Age=0; Path=/`;
});

describe("command palette", () => {
  it("normaliza acentos y mayúsculas", () => {
    expect(normalize("  Evaluación ")).toBe("evaluacion");
  });

  it("solo ofrece secciones permitidas y filtra sin acentos", () => {
    const employee = buildEntries(
      adminCapabilities({ permissions: ["profile.read"] }),
    );
    expect(employee.map((entry) => entry.label)).toEqual([
      "Dashboard",
      "Mi perfil",
      "Sesiones",
    ]);

    const admin = buildEntries(adminCapabilities({ permissions: ["*"] }));
    expect(filterEntries(admin, "correo").map((entry) => entry.href)).toEqual([
      "/admin/notifications",
    ]);
    expect(
      filterEntries(admin, "administracion").length,
    ).toBeGreaterThanOrEqual(3);
    expect(filterEntries(admin, "zzz")).toEqual([]);
  });
});

describe("Sidebar", () => {
  it("muestra el tenant del usuario y marca el ítem activo", () => {
    renderSidebar();
    expect(screen.getByTestId("sidebar-tenant")).toHaveTextContent("PeopleNet");
    expect(screen.getByRole("link", { name: "Usuarios" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("se colapsa a riel de iconos y persiste la preferencia en cookie", () => {
    renderSidebar();
    const toggle = screen.getByRole("button", {
      name: "Contraer barra lateral",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(toggle);

    expect(
      screen.getByRole("button", { name: "Expandir barra lateral" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(document.cookie).toContain(`${SIDEBAR_COOKIE}=collapsed`);
    // En el riel, Dashboard conserva su nombre accesible y cada grupo es un botón con menú.
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Administración" }),
    ).toHaveAttribute("aria-haspopup", "menu");
  });

  it("en el riel, el grupo abre un menú con sus destinos por teclado", async () => {
    renderSidebar(true);
    const trigger = screen.getByRole("button", { name: "Administración" });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "Enter" });

    const menu = await screen.findByRole("menu");
    const users = await screen.findByRole("menuitem", { name: "Usuarios" });
    expect(menu).toContainElement(users);
    expect(users).toHaveAttribute("href", "/admin/users");
    expect(users).toHaveAttribute("aria-current", "page");
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(menu, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("expandido: abre el grupo de la ruta activa y alterna los demás con aria-expanded", () => {
    renderSidebar();
    const admin = screen.getByRole("button", { name: "Administración" });
    const account = screen.getByRole("button", { name: "Cuenta" });
    expect(admin).toHaveAttribute("aria-expanded", "true");
    expect(account).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(account);
    expect(account).toHaveAttribute("aria-expanded", "true");
    const panel = document.getElementById(
      account.getAttribute("aria-controls") ?? "",
    );
    expect(panel).not.toHaveAttribute("inert");
    expect(panel).toContainElement(
      screen.getByRole("link", { name: "Mi perfil" }),
    );

    fireEvent.click(admin);
    expect(admin).toHaveAttribute("aria-expanded", "false");
    expect(
      document.getElementById(admin.getAttribute("aria-controls") ?? ""),
    ).toHaveAttribute("inert");
  });

  it("sin permisos de administración no muestra ese grupo", () => {
    renderSidebar(false, ["profile.read"]);
    expect(
      screen.queryByRole("button", { name: "Administración" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cuenta" })).toBeInTheDocument();
  });

  it("respeta la preferencia inicial colapsada (render de servidor sin parpadeo)", () => {
    renderSidebar(true);
    expect(screen.getByLabelText("Barra lateral")).toHaveAttribute(
      "data-collapsed",
      "true",
    );
  });
});
