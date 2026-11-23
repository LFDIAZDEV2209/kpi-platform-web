import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LoginForm } from "@/features/auth/components/login-form";

const replace = vi.fn();
const refresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace,
    refresh,
    push: vi.fn(),
    back: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

const okUser = {
  user: {
    id: "u1",
    email: "ana@peoplenet.com",
    firstName: "Ana",
    lastName: "Pérez",
    roles: [],
    permissions: [],
  },
};

function respond(status: number, body: unknown) {
  return vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(Response.json(body, { status }));
}

beforeEach(() => {
  replace.mockReset();
  refresh.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("LoginForm", () => {
  it("renderiza campos con labels reales", () => {
    render(<LoginForm />);
    expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute(
      "type",
      "email",
    );
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute(
      "type",
      "password",
    );
    expect(
      screen.getByRole("button", { name: "Iniciar sesión" }),
    ).toBeEnabled();
  });

  it("muestra errores por campo enlazados con aria-describedby sin llamar al BFF", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    const email = await screen.findByLabelText("Correo electrónico");
    await waitFor(() => expect(email).toHaveAttribute("aria-invalid", "true"));
    expect(email).toHaveAccessibleDescription("Ingresa tu correo electrónico");
    expect(screen.getByLabelText("Contraseña")).toHaveAccessibleDescription(
      "Ingresa tu contraseña",
    );
    expect(email).toHaveFocus();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("mapea el code del error a un mensaje general en español", async () => {
    respond(401, {
      title: "Unauthorized",
      status: 401,
      code: "invalid_credentials",
    });
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(
      screen.getByLabelText("Correo electrónico"),
      "ana@peoplenet.com",
    );
    await user.type(screen.getByLabelText("Contraseña"), "incorrecta");
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(
      await screen.findByText("El correo o la contraseña no son correctos."),
    ).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("permite mostrar y ocultar la contraseña", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(
      screen.getByRole("button", { name: "Mostrar contraseña" }),
    );

    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "text");
    expect(
      screen.getByRole("button", { name: "Ocultar contraseña" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("envía credenciales y redirige a next validado tras el éxito", async () => {
    const fetchSpy = respond(200, okUser);
    const user = userEvent.setup();
    render(<LoginForm next="/settings/profile" />);

    await user.type(
      screen.getByLabelText("Correo electrónico"),
      "ana@peoplenet.com",
    );
    await user.type(screen.getByLabelText("Contraseña"), "Str0ng!Pass");
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/settings/profile"),
    );
    const [url, init] = fetchSpy.mock.calls[0] ?? [];
    expect(url).toBe("/api/auth/login");
    expect(init?.body).toBe(
      JSON.stringify({ email: "ana@peoplenet.com", password: "Str0ng!Pass" }),
    );
    expect(refresh).toHaveBeenCalled();
  });

  it("ignora un next externo", async () => {
    respond(200, okUser);
    const user = userEvent.setup();
    render(<LoginForm next="//evil.com" />);

    await user.type(
      screen.getByLabelText("Correo electrónico"),
      "ana@peoplenet.com",
    );
    await user.type(screen.getByLabelText("Contraseña"), "x");
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
  });
});
