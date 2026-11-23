import { expect, test } from "@playwright/test";

import { PERSONAS, signIn } from "./support/session";

/**
 * Gestión de usuarios contra el mock del API (`e2e/mock-api/server.mjs`): la lista se lee en
 * el servidor y las mutaciones pasan por las rutas BFF reales (CSRF, permiso, bearer).
 */

test.describe("admin · usuarios", () => {
  test("lista usuarios y filtra por búsqueda", async ({ page, context }) => {
    await signIn(context, PERSONAS.admin);
    await page.goto("/admin/users");

    await expect(
      page.getByRole("heading", { level: 1, name: "Usuarios" }),
    ).toBeVisible();
    const table = page.getByRole("table");
    await expect(table.getByRole("row")).toHaveCount(5); // cabecera + 4
    await expect(table.getByText("luis.gomez@peoplenet.com")).toBeVisible();
    await expect(table.getByText("Pendiente de confirmar").filter({ visible: true })).toBeVisible();
    await expect(page.getByText("Mostrando 1–4 de 4 usuarios")).toBeVisible();

    await page
      .getByRole("searchbox", { name: "Buscar por nombre o correo" })
      .fill("gómez");
    await expect(page).toHaveURL(/search=g%C3%B3mez/);
    await expect(table.getByRole("row")).toHaveCount(2);
    await expect(table.getByText("Luis Gómez")).toBeVisible();

    await page
      .getByRole("searchbox", { name: "Buscar por nombre o correo" })
      .fill("nadie");
    await expect(
      page.getByRole("heading", {
        name: "Ningún usuario coincide con los filtros",
      }),
    ).toBeVisible();
  });

  test("crea un usuario y valida correo duplicado", async ({
    page,
    context,
  }) => {
    await signIn(context, PERSONAS.admin);
    await page.goto("/admin/users");

    await page.getByRole("button", { name: "Nuevo usuario" }).click();
    const dialog = page.getByRole("dialog", { name: "Nuevo usuario" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: "Crear usuario" }).click();
    await expect(dialog.getByText("Selecciona al menos un rol")).toBeVisible();

    await dialog
      .getByLabel("Correo electrónico")
      .fill("luis.gomez@peoplenet.com");
    await dialog.getByLabel("Nombre").fill("Luis");
    await dialog.getByLabel("Apellido").fill("Gómez");
    await dialog.getByRole("checkbox", { name: /Manager/ }).check();
    await dialog.getByRole("button", { name: "Crear usuario" }).click();
    await expect(
      dialog.getByText("Ya existe un usuario con este correo."),
    ).toBeVisible();

    await dialog
      .getByLabel("Correo electrónico")
      .fill("nuevo.usuario@peoplenet.com");
    await dialog.getByRole("button", { name: "Crear usuario" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Usuario creado")).toBeVisible();
  });

  test("restablece la contraseña desde las acciones de la fila", async ({
    page,
    context,
  }) => {
    await signIn(context, PERSONAS.admin);
    await page.goto("/admin/users");

    await page
      .getByRole("button", { name: "Acciones para Luis Gómez" })
      .click();
    await page
      .getByRole("menuitem", { name: "Restablecer contraseña" })
      .click();
    const confirm = page.getByRole("alertdialog", {
      name: "¿Restablecer la contraseña?",
    });
    await expect(confirm).toContainText("luis.gomez@peoplenet.com");
    await confirm.getByRole("button", { name: "Enviar enlace" }).click();

    await expect(confirm).toBeHidden();
    await expect(page.getByText("Enlace enviado")).toBeVisible();
  });

  test("muestra el error last_administrator al desactivar al último admin", async ({
    page,
    context,
  }) => {
    // Persona con permisos de escritura distinta del admin listado, para habilitar "Desactivar".
    await signIn(context, { ...PERSONAS.admin, sub: "u-other-admin" });
    await page.goto("/admin/users");

    await page.getByRole("button", { name: "Acciones para Ana Pérez" }).click();
    await page.getByRole("menuitem", { name: "Desactivar" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Desactivar" })
      .click();

    await expect(
      page.getByText("No puedes dejar la plataforma sin administradores", {
        exact: false,
      }),
    ).toBeVisible();
  });

  test("sin users.read: 403 y sin grupo Administración", async ({
    page,
    context,
  }) => {
    await signIn(context, PERSONAS.employee);
    await page.goto("/admin/users");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "No tienes acceso a esta sección",
      }),
    ).toBeVisible();
    await expect(page.getByText("users.read")).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Principal" });
    await expect(nav.getByText("Administración")).toHaveCount(0);
  });

  test("el BFF admin exige sesión, permiso y mismo origen", async ({
    page,
    context,
    baseURL,
  }) => {
    const anonymous = await page.request.get("/api/admin/users/import/job-1");
    expect(anonymous.status()).toBe(401);

    await signIn(context, PERSONAS.employee);
    const forbidden = await page.request.get("/api/admin/users/import/job-1");
    expect(forbidden.status()).toBe(403);
    expect(await forbidden.json()).toMatchObject({ code: "forbidden" });

    await context.clearCookies();
    await signIn(context, PERSONAS.admin);
    const crossSite = await page.request.post(
      "/api/admin/users/u-manager/reset-password",
      {
        headers: {
          Origin: "https://evil.example",
          "Sec-Fetch-Site": "cross-site",
        },
      },
    );
    expect(crossSite.status()).toBe(403);
    expect(await crossSite.json()).toMatchObject({ code: "csrf_rejected" });

    const sameOrigin = await page.request.post(
      "/api/admin/users/u-manager/reset-password",
      {
        headers: { Origin: baseURL ?? "", "Sec-Fetch-Site": "same-origin" },
      },
    );
    expect(sameOrigin.status()).toBe(202);
  });
});
