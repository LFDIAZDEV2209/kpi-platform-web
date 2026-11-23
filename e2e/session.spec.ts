import { expect, test } from "@playwright/test";

import { PERSONAS, signIn } from "./support/session";

/**
 * Sesión profesional: aviso de inactividad (con el reloj simulado de Playwright, sin esperar
 * 30 minutos reales) y gestión de sesiones activas contra el mock del API.
 */

test.describe("sesión · inactividad", () => {
  test("avisa a los 28 min, renueva con «Seguir conectado» y cierra a los 30 min", async ({
    page,
    context,
  }) => {
    await signIn(context, PERSONAS.employee);
    await page.clock.install({ time: new Date("2026-11-23T17:00:00Z") });
    let refreshCalls = 0;
    await page.route("**/api/auth/refresh", async (route) => {
      refreshCalls += 1;
      await route.fulfill({ status: 200, json: { user: {} } });
    });

    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { level: 1, name: "Hola, María" }),
    ).toBeVisible();
    await expect(page.locator("html[data-session-watch=active]")).toHaveCount(
      1,
    );

    await page.clock.fastForward("28:00");
    const warning = page.getByRole("alertdialog", { name: "¿Sigues ahí?" });
    await expect(warning).toBeVisible();
    await expect(warning).toContainText("cerraremos tu sesión por inactividad");

    await warning.getByRole("button", { name: "Seguir conectado" }).click();
    await expect(warning).toBeHidden();
    expect(refreshCalls).toBe(1);

    await page.clock.fastForward("30:00");
    await expect(page).toHaveURL(/\/login\?reason=idle&next=%2Fdashboard$/);
    await expect(
      page.getByText("Cerramos tu sesión por inactividad"),
    ).toBeVisible();
  });

  test("«Cerrar sesión» desde el aviso lleva a login con motivo logout", async ({
    page,
    context,
  }) => {
    await signIn(context, PERSONAS.employee);
    await page.clock.install({ time: new Date("2026-11-23T17:00:00Z") });
    await page.goto("/dashboard");
    await expect(page.locator("html[data-session-watch=active]")).toHaveCount(
      1,
    );

    await page.clock.fastForward("28:00");
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Cerrar sesión" })
      .click();

    await expect(page).toHaveURL(/\/login\?reason=logout$/);
    await expect(page.getByText("Cerraste sesión")).toBeVisible();
  });
});

test.describe("sesión · sesiones activas", () => {
  test("lista sesiones, revoca una y cierra las demás", async ({
    page,
    context,
  }) => {
    await signIn(context, PERSONAS.employee);
    await page.goto("/settings/profile");
    await page.getByRole("link", { name: /Sesiones activas/ }).click();

    await expect(page).toHaveURL(/\/settings\/sessions$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Sesiones activas" }),
    ).toBeVisible();
    const list = page.getByRole("list", { name: "Sesiones activas" });
    await expect(list.getByRole("listitem")).toHaveCount(3);
    await expect(list.getByRole("listitem").first()).toContainText(
      "Chrome en Windows",
    );
    await expect(list.getByRole("listitem").first()).toContainText(
      "Esta sesión",
    );

    await page
      .getByRole("button", { name: "Cerrar sesión en Safari en iOS" })
      .click();
    const confirm = page.getByRole("alertdialog", {
      name: "¿Cerrar esta sesión?",
    });
    await confirm.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(confirm).toBeHidden();
    await expect(page.getByText("Sesión cerrada")).toBeVisible();

    await page
      .getByRole("button", { name: "Cerrar las demás sesiones" })
      .click();
    await page
      .getByRole("alertdialog", { name: "¿Cerrar las demás sesiones?" })
      .getByRole("button", { name: "Cerrar sesión" })
      .click();
    await expect(page.getByText("Cerramos las demás sesiones")).toBeVisible();
  });

  test("el BFF de sesiones exige sesión y mismo origen", async ({
    page,
    context,
    baseURL,
  }) => {
    const anonymous = await page.request.get("/api/auth/sessions");
    expect(anonymous.status()).toBe(401);

    await signIn(context, PERSONAS.employee);
    const crossSite = await page.request.delete("/api/auth/sessions/s-phone", {
      headers: {
        Origin: "https://evil.example",
        "Sec-Fetch-Site": "cross-site",
      },
    });
    expect(crossSite.status()).toBe(403);

    const sameOrigin = await page.request.delete("/api/auth/sessions/s-phone", {
      headers: { Origin: baseURL ?? "", "Sec-Fetch-Site": "same-origin" },
    });
    expect(sameOrigin.status()).toBe(204);
  });
});
