import { expect, test } from "@playwright/test";

import { PERSONAS, signIn } from "./support/session";

/** Cola de solicitudes de acceso contra el mock del API (lecturas en servidor + BFF real). */
test.describe("admin · solicitudes de acceso", () => {
  test("badge de pendientes, aprobar con roles y rechazar con motivo", async ({
    page,
    context,
  }) => {
    await signIn(context, PERSONAS.admin);
    await page.goto("/dashboard");

    const nav = page.getByRole("navigation", { name: "Principal" }).first();
    const link = nav.getByRole("link", { name: /Solicitudes/ });
    await expect(link).toContainText("2");
    await link.click();

    await expect(page).toHaveURL(/\/admin\/access-requests$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Solicitudes de acceso" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Pendientes", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    const table = page.getByRole("table");
    await expect(table.getByRole("row")).toHaveCount(3);

    await page
      .getByRole("button", { name: "Revisar solicitud de Nora Salas" })
      .click();
    const dialog = page.getByRole("dialog", {
      name: /Solicitud de Nora Salas/,
    });
    await expect(dialog).toContainText("mi líder es Luis Gómez");
    await expect(
      dialog.getByRole("checkbox", { name: /Employee/ }),
    ).toBeChecked();
    await dialog.getByRole("checkbox", { name: /Manager/ }).check();
    await dialog.getByRole("button", { name: "Aprobar e invitar" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Solicitud aprobada")).toBeVisible();

    await page
      .getByRole("button", { name: "Revisar solicitud de Iván Ríos" })
      .click();
    const second = page.getByRole("dialog", { name: /Solicitud de Iván Ríos/ });
    await second.getByRole("button", { name: "Rechazar…" }).click();
    await second
      .getByLabel(/Motivo del rechazo/)
      .fill("Contratista sin alta en nómina");
    await second.getByRole("button", { name: "Rechazar solicitud" }).click();
    await expect(page.getByText("Solicitud rechazada")).toBeVisible();
  });

  test("filtra por estado", async ({ page, context }) => {
    await signIn(context, PERSONAS.admin);
    await page.goto("/admin/access-requests");

    await page.getByRole("link", { name: "Aprobadas" }).click();
    await expect(page).toHaveURL(/status=approved/);
    await expect(page.getByRole("table").getByRole("row")).toHaveCount(2);
    await expect(page.getByRole("table")).toContainText("Elena Vega");

    await page.getByRole("link", { name: "Todas" }).click();
    await expect(page.getByRole("table").getByRole("row")).toHaveCount(5);
  });

  test("sin users.write: 403 y sin entrada en el menú", async ({
    page,
    context,
  }) => {
    await signIn(context, PERSONAS.employee);
    await page.goto("/admin/access-requests");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "No tienes acceso a esta sección",
      }),
    ).toBeVisible();

    const forbidden = await page.request.post(
      "/api/admin/access-requests/ar-nora/approve",
      {
        headers: {
          Origin: test.info().project.use.baseURL ?? "",
          "Sec-Fetch-Site": "same-origin",
        },
        data: {},
      },
    );
    expect(forbidden.status()).toBe(403);
  });
});
