import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RequestAccessForm } from "@/features/auth/components/request-access-form";
import { accessRequestSchema } from "@/features/auth/schemas";

afterEach(() => vi.restoreAllMocks());

describe("accessRequestSchema", () => {
  const valid = {
    email: " ana@empresa.com ",
    firstName: "Ana",
    lastName: "Pérez",
  };

  it("acepta lo mínimo y omite opcionales vacíos", () => {
    const result = accessRequestSchema.safeParse({
      ...valid,
      companyName: "  ",
      message: "",
    });
    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      email: "ana@empresa.com",
      firstName: "Ana",
      lastName: "Pérez",
    });
  });

  it("conserva empresa y mensaje recortados", () => {
    const result = accessRequestSchema.safeParse({
      ...valid,
      companyName: " PeopleNet ",
      message: " Soy del área de Nómina. ",
    });
    expect(result.data).toMatchObject({
      companyName: "PeopleNet",
      message: "Soy del área de Nómina.",
    });
  });

  it("exige correo válido, nombre y apellido; limita y rechaza HTML en el mensaje", () => {
    expect(
      accessRequestSchema.safeParse({ email: "x", firstName: "", lastName: "" })
        .success,
    ).toBe(false);
    expect(
      accessRequestSchema.safeParse({ ...valid, message: "a".repeat(1001) })
        .success,
    ).toBe(false);
    const html = accessRequestSchema.safeParse({
      ...valid,
      message: "<b>hola</b>",
    });
    expect(html.error?.issues[0]?.message).toBe(
      "El mensaje no puede contener HTML",
    );
  });

  it("no acepta campos de contraseña (no es un registro)", () => {
    const result = accessRequestSchema.safeParse({
      ...valid,
      password: "Str0ng!Passw0rd",
    });
    expect(result.data).not.toHaveProperty("password");
  });
});

describe("RequestAccessForm", () => {
  it("valida en cliente con mensajes enlazados a cada campo", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const user = userEvent.setup();
    render(<RequestAccessForm />);

    await user.click(screen.getByRole("button", { name: "Enviar solicitud" }));

    const email = await screen.findByLabelText("Correo corporativo");
    await waitFor(() => expect(email).toHaveAttribute("aria-invalid", "true"));
    expect(email).toHaveAccessibleDescription("Ingresa tu correo electrónico");
    expect(screen.getByLabelText("Nombre")).toHaveAccessibleDescription(
      "Ingresa tu nombre",
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("envía al BFF y muestra la confirmación sin revelar si la cuenta existe", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        Response.json({ status: "received" }, { status: 202 }),
      );
    const user = userEvent.setup();
    render(<RequestAccessForm />);

    await user.type(
      screen.getByLabelText("Correo corporativo"),
      "ana@empresa.com",
    );
    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("Apellido"), "Pérez");
    await user.type(
      screen.getByLabelText(/Mensaje para RRHH/),
      "Área de Nómina",
    );
    await user.click(screen.getByRole("button", { name: "Enviar solicitud" }));

    expect(
      await screen.findByRole("heading", { name: "Recibimos tu solicitud" }),
    ).toBeInTheDocument();
    const [url, init] = fetchSpy.mock.calls[0] ?? [];
    expect(url).toBe("/api/auth/access-requests");
    expect(JSON.parse(String(init?.body))).toEqual({
      email: "ana@empresa.com",
      firstName: "Ana",
      lastName: "Pérez",
      message: "Área de Nómina",
    });
  });

  it("muestra un error accionable si el API limita la frecuencia", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json(
        { title: "x", status: 429, code: "rate_limited" },
        { status: 429 },
      ),
    );
    const user = userEvent.setup();
    render(<RequestAccessForm />);

    await user.type(
      screen.getByLabelText("Correo corporativo"),
      "ana@empresa.com",
    );
    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("Apellido"), "Pérez");
    await user.click(screen.getByRole("button", { name: "Enviar solicitud" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Demasiados intentos",
    );
  });
});
