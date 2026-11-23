import { expect, test } from "@playwright/test";

import { PERSONAS, signIn } from "./support/session";

/**
 * Importación CSV y correos masivos contra el mock del API. El mock avanza el job/batch en
 * cada consulta, así que el polling real (2 s) lleva la UI de "Procesando" al estado final.
 */

const CSV = [
  "email,firstName,lastName,roles",
  "nuevo1@peoplenet.com,Nora,Uno,Employee",
  "sin-arroba.peoplenet.com,Error,Tres,Employee",
].join("\n");

test.describe("admin · importación y correos", () => {
  test("importa un CSV, sigue el progreso y muestra los errores", async ({
    page,
    context,
  }) => {
    await signIn(context, PERSONAS.admin);
    await page.goto("/admin/users/import");

    await expect(
      page.getByRole("heading", { level: 1, name: "Importar usuarios" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Descargar plantilla" }),
    ).toHaveAttribute("href", "/templates/plantilla-usuarios.csv");

    // Validación en cliente: tipo de archivo.
    await page.getByLabel("Archivo CSV de usuarios").setInputFiles({
      name: "usuarios.xlsx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer: Buffer.from("x"),
    });
    await expect(page.getByText("El archivo debe ser .csv")).toBeVisible();

    await page.getByLabel("Archivo CSV de usuarios").setInputFiles({
      name: "usuarios.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(CSV, "utf8"),
    });
    await expect(page.getByText("usuarios.csv")).toBeVisible();
    await page.getByRole("button", { name: "Importar usuarios" }).click();

    await expect(page).toHaveURL(/\/admin\/users\/import\?job=job-\d+$/);
    const progress = page.getByRole("region", {
      name: "Importación de usuarios",
    });
    await expect(progress.getByText("Procesando")).toBeVisible();
    await expect(progress.getByText("Completado con errores")).toBeVisible({
      timeout: 10_000,
    });
    await expect(progress.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100",
    );

    const errors = page.getByRole("region", { name: "Filas con error" });
    await expect(errors.getByRole("row")).toHaveCount(3);
    await expect(errors.getByText("Correo inválido")).toBeVisible();
    await expect(
      errors.getByRole("link", { name: "Descargar errores CSV" }),
    ).toHaveAttribute(
      "href",
      /\/api\/admin\/users\/import\/job-\d+\/errors\.csv$/,
    );

    const csvResponse = await page.request.get(
      (await errors
        .getByRole("link", { name: "Descargar errores CSV" })
        .getAttribute("href")) ?? "",
    );
    expect(csvResponse.status()).toBe(200);
    expect(csvResponse.headers()["content-disposition"]).toContain(
      "attachment",
    );
    expect(await csvResponse.text()).toContain("rowNumber,email,error");

    await page.getByRole("button", { name: "Importar otro archivo" }).click();
    await expect(page).toHaveURL(/\/admin\/users\/import$/);
  });

  test("envía un correo masivo por rol con vista previa y confirmación", async ({
    page,
    context,
  }) => {
    await signIn(context, PERSONAS.admin);
    await page.goto("/admin/notifications");

    await expect(
      page.getByRole("heading", { level: 1, name: "Correos masivos" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Revisar y enviar" }).click();
    await expect(
      page.getByText("Elige el rol que recibirá el correo"),
    ).toBeVisible();
    await expect(page.getByText("Escribe el asunto")).toBeVisible();

    await page.getByRole("combobox", { name: "Rol" }).click();
    await page.getByRole("option", { name: "Manager" }).click();
    await page.getByLabel("Asunto").fill("Cierre de periodo");
    await page.getByLabel("Mensaje").fill("<b>Hola</b>");
    await page.getByRole("button", { name: "Revisar y enviar" }).click();
    await expect(
      page.getByText("El mensaje no puede contener HTML; escribe solo texto"),
    ).toBeVisible();

    await page
      .getByLabel("Mensaje")
      .fill("Hola equipo:\nEl periodo cierra el viernes.");
    const preview = page.getByRole("complementary", { name: "Vista previa" });
    await expect(preview).toContainText("Cierre de periodo");
    await expect(preview).toContainText(
      "Todas las personas activas con el rol Manager",
    );
    await expect(preview).toContainText("El periodo cierra el viernes.");

    await page.getByRole("button", { name: "Revisar y enviar" }).click();
    const confirm = page.getByRole("alertdialog", {
      name: "¿Enviar este correo?",
    });
    await confirm.getByRole("button", { name: "Enviar ahora" }).click();

    await expect(page).toHaveURL(/\/admin\/notifications\?batch=batch-\d+$/);
    const progress = page.getByRole("region", { name: "“Cierre de periodo”" });
    await expect(progress.getByText("Enviado", { exact: true })).toBeVisible({
      timeout: 10_000,
    });
    await expect(
      page.getByRole("button", { name: "Redactar otro correo" }),
    ).toBeVisible();
  });

  test("selecciona personas concretas como destinatarios", async ({
    page,
    context,
  }) => {
    await signIn(context, PERSONAS.admin);
    await page.goto("/admin/notifications");

    await page.getByRole("tab", { name: "Por persona" }).click();
    await page
      .getByRole("searchbox", { name: "Buscar personas" })
      .fill("gómez");
    await page.getByRole("checkbox", { name: /Luis Gómez/ }).check();
    await expect(
      page.getByText("1 de 1,000 destinatarios seleccionados"),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Quitar a Luis Gómez" }),
    ).toBeVisible();

    await page.getByLabel("Asunto").fill("Aviso");
    await page.getByLabel("Mensaje").fill("Mensaje de prueba.");
    await page.getByRole("button", { name: "Revisar y enviar" }).click();
    await expect(page.getByRole("alertdialog")).toContainText(
      "1 persona seleccionada",
    );
  });
});
