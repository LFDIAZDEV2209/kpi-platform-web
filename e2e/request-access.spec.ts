import { expect, test } from "@playwright/test";

import { signIn } from "./support/session";

/**
 * Solicitud de acceso (sin autoregistro): enlace desde login, validación, envío real por el BFF
 * contra el mock del API y redirección de enlaces antiguos a /register.
 */
test.describe("solicitud de acceso", () => {
  test("desde login se solicita acceso y se confirma la recepción", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Solicita acceso" }).click();

    await expect(page).toHaveURL(/\/request-access$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Solicita acceso" }),
    ).toBeVisible();
    await expect(
      page.getByText("Este ERP no permite crear cuentas por cuenta propia"),
    ).toBeVisible();
    await expect(page.getByLabel(/contraseña/i)).toHaveCount(0);

    await page.getByRole("button", { name: "Enviar solicitud" }).click();
    await expect(page.getByText("Ingresa tu correo electrónico")).toBeVisible();

    await page
      .getByLabel("Correo corporativo")
      .fill("nuevo.colaborador@peoplenet.com");
    await page.getByLabel("Nombre").fill("Nora");
    await page.getByLabel("Apellido").fill("Salas");
    await page.getByLabel(/Empresa/).fill("PeopleNet");
    await page
      .getByLabel(/Mensaje para RRHH/)
      .fill("Ingresé al área de Nómina esta semana.");
    await page.getByRole("button", { name: "Enviar solicitud" }).click();

    await expect(
      page.getByRole("heading", { name: "Recibimos tu solicitud" }),
    ).toBeVisible();
    await expect(
      page.getByRole("status").filter({ hasText: "Recibimos tu solicitud" }),
    ).toContainText("nuevo.colaborador@peoplenet.com");
  });

  test("muestra el límite de frecuencia del API", async ({ page }) => {
    await page.goto("/request-access");
    await page.getByLabel("Correo corporativo").fill("limite@peoplenet.com");
    await page.getByLabel("Nombre").fill("Lía");
    await page.getByLabel("Apellido").fill("Mora");
    await page.getByRole("button", { name: "Enviar solicitud" }).click();

    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "No pudimos enviar tu solicitud" }),
    ).toContainText("Demasiados intentos");
  });

  test("/register ya no existe: redirige a la solicitud de acceso", async ({
    page,
  }) => {
    const response = await page.goto("/register");
    expect(response?.url()).toMatch(/\/request-access$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Solicita acceso" }),
    ).toBeVisible();

    const legacyApi = await page.request.post("/api/auth/register", {
      data: {
        email: "x@y.com",
        password: "Str0ng!Passw0rd",
        firstName: "X",
        lastName: "Y",
      },
    });
    expect(legacyApi.status()).toBe(404);
  });

  test("el BFF rechaza solicitudes de otro origen", async ({ page }) => {
    const crossSite = await page.request.post("/api/auth/access-requests", {
      headers: {
        Origin: "https://evil.example",
        "Sec-Fetch-Site": "cross-site",
      },
      data: { email: "a@b.com", firstName: "A", lastName: "B" },
    });
    expect(crossSite.status()).toBe(403);
  });

  test("con sesión iniciada, /request-access lleva al dashboard", async ({
    page,
    context,
  }) => {
    await signIn(context);
    await page.goto("/request-access");
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
