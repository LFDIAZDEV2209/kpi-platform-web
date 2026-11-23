import { describe, expect, it } from "vitest";

import {
  bulkPercent,
  bulkStatus,
} from "@/features/admin/components/notification-composer";
import { importPercent } from "@/features/admin/components/import-workspace";
import {
  MAX_IMPORT_BYTES,
  MAX_RECIPIENTS,
  bulkNotificationSchema,
  importFileSchema,
} from "@/features/admin/schemas";

function csv(name: string, size: number, type = "text/csv"): File {
  return new File([new Uint8Array(size)], name, { type });
}

function firstMessage(result: {
  success: boolean;
  error?: { issues: { message: string }[] };
}) {
  return result.error?.issues[0]?.message;
}

describe("importFileSchema", () => {
  it("acepta CSV dentro del límite, incluido el MIME de Excel en Windows", () => {
    expect(importFileSchema.safeParse(csv("usuarios.csv", 1024)).success).toBe(
      true,
    );
    expect(
      importFileSchema.safeParse(
        csv("USUARIOS.CSV", 10, "application/vnd.ms-excel"),
      ).success,
    ).toBe(true);
    expect(
      importFileSchema.safeParse(csv("usuarios.csv", MAX_IMPORT_BYTES)).success,
    ).toBe(true);
  });

  it.each([
    ["vacío", csv("usuarios.csv", 0), "El archivo está vacío"],
    [
      "mayor a 5 MB",
      csv("usuarios.csv", MAX_IMPORT_BYTES + 1),
      "El archivo supera el máximo de 5 MB",
    ],
    [
      "con otra extensión",
      csv("usuarios.xlsx", 10),
      "El archivo debe ser .csv",
    ],
    [
      "con MIME no CSV",
      csv("usuarios.csv", 10, "application/pdf"),
      "El archivo debe ser .csv",
    ],
  ])("rechaza archivo %s", (_label, file, message) => {
    expect(firstMessage(importFileSchema.safeParse(file))).toBe(message);
  });

  it("rechaza valores que no son archivo", () => {
    expect(firstMessage(importFileSchema.safeParse("texto"))).toBe(
      "Selecciona un archivo CSV",
    );
    expect(importFileSchema.safeParse(null).success).toBe(false);
  });
});

describe("bulkNotificationSchema", () => {
  const base = { subject: "Cierre de periodo", message: "Hola equipo." };

  it("acepta destinatarios por rol", () => {
    const result = bulkNotificationSchema.safeParse({
      ...base,
      recipients: { role: "Manager" },
    });
    expect(result.success).toBe(true);
  });

  it("acepta y deduplica usuarios seleccionados", () => {
    const result = bulkNotificationSchema.safeParse({
      ...base,
      recipients: { userIds: ["u-1", "u-2", "u-1"] },
    });
    expect(result.data?.recipients).toEqual({ userIds: ["u-1", "u-2"] });
  });

  it("rechaza más de 1,000 destinatarios", () => {
    const userIds = Array.from(
      { length: MAX_RECIPIENTS + 1 },
      (_, index) => `u-${index}`,
    );
    const result = bulkNotificationSchema.safeParse({
      ...base,
      recipients: { userIds },
    });
    expect(result.success).toBe(false);
  });

  it("rechaza recipients vacíos o con rol y usuarios a la vez", () => {
    expect(
      bulkNotificationSchema.safeParse({ ...base, recipients: {} }).success,
    ).toBe(false);
    expect(
      bulkNotificationSchema.safeParse({ ...base, recipients: { userIds: [] } })
        .success,
    ).toBe(false);
    expect(
      bulkNotificationSchema.safeParse({
        ...base,
        recipients: { role: "Manager", userIds: ["u-1"] },
      }).success,
    ).toBe(false);
  });

  it.each([
    "<b>Hola</b>",
    "Hola <br/> equipo",
    "<!-- x -->",
    '<img src="x">',
    "</p>",
  ])("rechaza HTML en el mensaje: %s", (message) => {
    const result = bulkNotificationSchema.safeParse({
      ...base,
      message,
      recipients: { role: "Manager" },
    });
    expect(firstMessage(result)).toBe(
      "El mensaje no puede contener HTML; escribe solo texto",
    );
  });

  it("permite texto con < y > que no forman etiquetas", () => {
    const result = bulkNotificationSchema.safeParse({
      ...base,
      message: "Meta: avance < 80 % y NPS > 50.",
      recipients: { role: "Manager" },
    });
    expect(result.success).toBe(true);
  });

  it("limita longitud de asunto y mensaje", () => {
    expect(
      bulkNotificationSchema.safeParse({
        ...base,
        subject: "a".repeat(151),
        recipients: { role: "M" },
      }).success,
    ).toBe(false);
    expect(
      bulkNotificationSchema.safeParse({
        ...base,
        message: "a".repeat(5001),
        recipients: { role: "M" },
      }).success,
    ).toBe(false);
  });
});

describe("progreso", () => {
  it("calcula el porcentaje de importación", () => {
    expect(
      importPercent({ status: "queued", total: 0, processed: 0 }),
    ).toBeNull();
    expect(
      importPercent({ status: "processing", total: 4, processed: 1 }),
    ).toBe(25);
    expect(
      importPercent({
        status: "completed_with_errors",
        total: 4,
        processed: 3,
      }),
    ).toBe(100);
  });

  it("calcula el porcentaje de envío y tolera estados desconocidos", () => {
    expect(
      bulkPercent({ status: "sending", total: 10, sent: 4, failed: 1 }),
    ).toBe(50);
    expect(bulkStatus("completed").label).toBe("Enviado");
    expect(bulkStatus("paused_by_provider")).toEqual({
      label: "En curso",
      tone: "running",
    });
  });
});
