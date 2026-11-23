import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  SessionActivityProvider,
  formatCountdown,
} from "@/features/session/session-activity-provider";
import { resetRedirectGuard } from "@/lib/auth/client-session";
import { createFakeBus } from "./fake-channel";

const navigate = vi.fn();
vi.mock("@/lib/navigation", () => ({
  hardNavigate: (url: string) => navigate(url),
  currentPathWithSearch: () => "/admin/users?page=2",
}));

const CONFIG = { idleMs: 30 * 60_000, warnMs: 2 * 60_000 };

function renderProvider(bus = createFakeBus()) {
  return render(
    <SessionActivityProvider config={CONFIG} createChannel={bus.connect}>
      <p>Contenido</p>
    </SessionActivityProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: false });
  navigate.mockReset();
  resetRedirectGuard();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("formatCountdown", () => {
  it("formatea m:ss redondeando hacia arriba", () => {
    expect(formatCountdown(120_000)).toBe("2:00");
    expect(formatCountdown(61_001)).toBe("1:02");
    expect(formatCountdown(-5)).toBe("0:00");
  });
});

describe("SessionActivityProvider", () => {
  it("muestra el aviso con cuenta regresiva y renueva con «Seguir conectado»", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json({ user: {} }, { status: 200 }));
    renderProvider();

    act(() => vi.advanceTimersByTime(28 * 60_000));
    const dialog = screen.getByRole("alertdialog", { name: "¿Sigues ahí?" });
    expect(dialog).toHaveTextContent("2:00");

    act(() => vi.advanceTimersByTime(5_000));
    expect(dialog).toHaveTextContent("1:55");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Seguir conectado" }));
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/auth/refresh",
      expect.objectContaining({ method: "POST" }),
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("al vencer cierra sesión y redirige a /login?reason=idle conservando la ruta", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 204 }));
    renderProvider();

    await act(async () => {
      vi.advanceTimersByTime(30 * 60_000);
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/auth/logout",
      expect.objectContaining({ method: "POST" }),
    );
    expect(navigate).toHaveBeenCalledWith(
      "/login?reason=idle&next=%2Fadmin%2Fusers%3Fpage%3D2",
    );
  });

  it("si el refresh responde 401 termina la sesión como expirada", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      String(input).endsWith("/refresh")
        ? Response.json(
            { title: "x", status: 401, code: "session_expired" },
            { status: 401 },
          )
        : new Response(null, { status: 204 }),
    );
    renderProvider();
    act(() => vi.advanceTimersByTime(28 * 60_000));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Seguir conectado" }));
    });

    expect(navigate).toHaveBeenCalledWith(
      "/login?reason=expired&next=%2Fadmin%2Fusers%3Fpage%3D2",
    );
  });

  it("la actividad del usuario aplaza el aviso", () => {
    renderProvider();
    act(() => vi.advanceTimersByTime(20 * 60_000));
    fireEvent.keyDown(window, { key: "a" });
    act(() => vi.advanceTimersByTime(20 * 60_000));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("sale sin llamar al API cuando otra pestaña cierra sesión", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const bus = createFakeBus();
    renderProvider(bus);
    const otherTab = bus.connect();

    act(() => otherTab.post({ type: "logout", reason: "idle" }));

    expect(navigate).toHaveBeenCalledWith(
      "/login?reason=idle&next=%2Fadmin%2Fusers%3Fpage%3D2",
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
