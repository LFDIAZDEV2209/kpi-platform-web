import { expect, test, type BrowserContext } from "@playwright/test";

/**
 * Flujo de auth sin backend: se mockean las rutas BFF en el navegador con `page.route`.
 * El login simulado deja una cookie `kpi_at` con un JWT de prueba (el BFF solo decodifica
 * y verifica `exp`; la firma la valida el API real, que aquí no interviene).
 */

const BASE_URL = `http://localhost:${process.env.PORT ?? 3000}`;

function fakeAccessToken(): string {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const payload = {
    sub: "e2e-user",
    email: "ana@peoplenet.com",
    name: "Ana Pérez",
    role: ["Employee"],
    perm: ["profile.read"],
    exp: Math.floor(Date.now() / 1000) + 900,
  };
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.e2e`;
}

async function setSessionCookie(context: BrowserContext) {
  await context.addCookies([
    {
      name: "kpi_at",
      value: fakeAccessToken(),
      url: BASE_URL,
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

test.describe("autenticación", () => {
  test("login exitoso redirige al dashboard", async ({ page, context }) => {
    await page.route("**/api/auth/login", async (route) => {
      await setSessionCookie(context);
      await route.fulfill({
        status: 200,
        json: {
          user: {
            id: "e2e-user",
            email: "ana@peoplenet.com",
            firstName: "Ana",
            lastName: "Pérez",
            roles: ["Employee"],
            permissions: ["profile.read"],
          },
        },
      });
    });

    await page.goto("/login");
    await page.getByLabel("Correo electrónico").fill("ana@peoplenet.com");
    await page.getByLabel("Contraseña", { exact: true }).fill("Str0ng!Pass");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Hola, Ana" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Aún no hay datos" }),
    ).toBeVisible();
  });

  test("credenciales inválidas muestran un error", async ({ page }) => {
    await page.route("**/api/auth/login", (route) =>
      route.fulfill({
        status: 401,
        json: {
          title: "Unauthorized",
          status: 401,
          code: "invalid_credentials",
        },
      }),
    );

    await page.goto("/login");
    await page.getByLabel("Correo electrónico").fill("ana@peoplenet.com");
    await page.getByLabel("Contraseña", { exact: true }).fill("incorrecta");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: "No pudimos iniciar sesión" }),
    ).toContainText("El correo o la contraseña no son correctos.");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("/dashboard sin sesión redirige a /login con next", async ({ page }) => {
    await page.goto("/dashboard");

    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Inicia sesión" }),
    ).toBeVisible();
  });

  test("usuario autenticado que entra a /login va al dashboard", async ({
    page,
    context,
  }) => {
    await setSessionCookie(context);
    await page.goto("/login");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("el shell es navegable con teclado (skip link y menú de usuario)", async ({
    page,
    context,
  }) => {
    await setSessionCookie(context);
    await page.goto("/dashboard");

    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Saltar al contenido" });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();

    const menu = page.getByRole("button", { name: /Menú de usuario/ });
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("menuitem", { name: "Cerrar sesión" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
  });
});
