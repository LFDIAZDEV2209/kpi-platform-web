import { describe, expect, it } from "vitest";

import {
  activeHref,
  adminNavFor,
  PRIMARY_NAV,
} from "@/components/layout/nav-items";
import {
  adminCapabilities,
  hasPermission,
  PERMISSIONS,
} from "@/lib/auth/permissions";

describe("hasPermission", () => {
  it("concede cualquier permiso con el comodín *", () => {
    const admin = { permissions: ["*"] };
    for (const permission of Object.values(PERMISSIONS)) {
      expect(hasPermission(admin, permission)).toBe(true);
    }
  });

  it("concede solo los permisos presentes", () => {
    const manager = { permissions: ["users.read", "kpis.read"] };
    expect(hasPermission(manager, "users.read")).toBe(true);
    expect(hasPermission(manager, "users.write")).toBe(false);
    expect(hasPermission(manager, "notifications.send")).toBe(false);
  });

  it("no concede nada sin sesión o sin permisos", () => {
    expect(hasPermission(null, "users.read")).toBe(false);
    expect(hasPermission(undefined, "users.read")).toBe(false);
    expect(hasPermission({ permissions: [] }, "users.read")).toBe(false);
  });

  it("no interpreta comodines parciales (users.* no es soportado por el API)", () => {
    expect(hasPermission({ permissions: ["users.*"] }, "users.read")).toBe(
      false,
    );
  });
});

describe("navegación de administración", () => {
  it("oculta el grupo sin permisos y lo muestra con users.read", () => {
    expect(
      adminNavFor(adminCapabilities({ permissions: ["profile.read"] })),
    ).toEqual([]);
    const items = adminNavFor(
      adminCapabilities({ permissions: ["users.read"] }),
    );
    expect(items.map((item) => item.label)).toEqual(["Usuarios"]);
  });

  it("con * muestra Usuarios, Solicitudes, Importar y Correos", () => {
    const items = adminNavFor(adminCapabilities({ permissions: ["*"] }));
    expect(items.map((item) => item.label)).toEqual([
      "Usuarios",
      "Solicitudes",
      "Importar",
      "Correos",
    ]);
  });

  it("marca activo el prefijo más largo", () => {
    const items = [
      ...PRIMARY_NAV,
      { label: "Usuarios", href: "/admin/users", icon: PRIMARY_NAV[0]!.icon },
      {
        label: "Importar",
        href: "/admin/users/import",
        icon: PRIMARY_NAV[0]!.icon,
      },
    ];
    expect(activeHref("/admin/users", items)).toBe("/admin/users");
    expect(activeHref("/admin/users/import", items)).toBe(
      "/admin/users/import",
    );
    expect(activeHref("/admin/usersx", items)).toBeNull();
    expect(activeHref("/dashboard", items)).toBe("/dashboard");
  });
});
