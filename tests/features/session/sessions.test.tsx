import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  SessionsList,
  sortSessions,
} from "@/features/session/components/sessions-list";
import { formatRelative } from "@/features/session/format";
import { describeUserAgent } from "@/features/session/user-agent";
import { parseSessionConfig } from "@/lib/session-config";
import type { AuthSession } from "@/types/sessions";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, replace: vi.fn(), push: vi.fn() }),
}));

const NOW = new Date("2026-11-23T18:00:00Z").getTime();

const SESSIONS: AuthSession[] = [
  {
    id: "s-phone",
    createdAt: "2026-11-20T15:30:00Z",
    lastUsedAt: "2026-11-23T17:00:00Z",
    ipAddress: "187.190.40.7",
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1",
    current: false,
  },
  {
    id: "s-current",
    createdAt: "2026-11-23T14:00:00Z",
    lastUsedAt: "2026-11-23T17:59:30Z",
    ipAddress: "189.203.14.22",
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
    current: true,
  },
];

beforeEach(() => refresh.mockReset());
afterEach(() => vi.restoreAllMocks());

describe("describeUserAgent", () => {
  it.each([
    [SESSIONS[1]!.userAgent, "Chrome en Windows", "desktop"],
    [SESSIONS[0]!.userAgent, "Safari en iOS", "mobile"],
    [
      "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
      "Chrome en Android",
      "tablet",
    ],
    [
      "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0",
      "Edge en Windows",
      "desktop",
    ],
    [null, "Dispositivo desconocido", "unknown"],
  ])("describe %s", (ua, label, kind) => {
    expect(describeUserAgent(ua)).toMatchObject({ label, kind });
  });
});

describe("formatRelative", () => {
  it("formatea en es-MX", () => {
    expect(formatRelative("2026-11-23T17:59:30Z", NOW)).toBe("hace un momento");
    expect(formatRelative("2026-11-23T17:00:00Z", NOW)).toBe("hace 1 hora");
    expect(formatRelative("2026-11-21T18:00:00Z", NOW)).toBe("anteayer");
    expect(formatRelative(null, NOW)).toBe("sin registro");
    // Desfase de reloj: una fecha futura no se muestra como "dentro de…".
    expect(formatRelative("2026-11-23T18:14:00Z", NOW)).toBe("hace un momento");
  });
});

describe("parseSessionConfig", () => {
  it("usa 30/2 min por defecto y respeta valores válidos", () => {
    expect(parseSessionConfig({})).toEqual({
      idleMs: 30 * 60_000,
      warnMs: 2 * 60_000,
    });
    expect(
      parseSessionConfig({
        NEXT_PUBLIC_SESSION_IDLE_MINUTES: "15",
        NEXT_PUBLIC_SESSION_WARN_MINUTES: "1",
      }),
    ).toEqual({ idleMs: 15 * 60_000, warnMs: 60_000 });
  });

  it("cae a los defaults si el aviso no es anterior al cierre o el valor es inválido", () => {
    const fallback = { idleMs: 30 * 60_000, warnMs: 2 * 60_000 };
    expect(
      parseSessionConfig({
        NEXT_PUBLIC_SESSION_IDLE_MINUTES: "2",
        NEXT_PUBLIC_SESSION_WARN_MINUTES: "5",
      }),
    ).toEqual(fallback);
    expect(
      parseSessionConfig({ NEXT_PUBLIC_SESSION_IDLE_MINUTES: "abc" }),
    ).toEqual(fallback);
  });
});

describe("SessionsList", () => {
  it("muestra la sesión actual primero, marcada y sin botón de cierre", () => {
    render(<SessionsList sessions={SESSIONS} now={NOW} />);
    const items = within(
      screen.getByRole("list", { name: "Sesiones activas" }),
    ).getAllByRole("listitem");
    expect(sortSessions(SESSIONS)[0]!.id).toBe("s-current");
    expect(items[0]).toHaveTextContent("Chrome en Windows");
    expect(items[0]).toHaveTextContent("Esta sesión");
    expect(within(items[0]!).queryByRole("button")).not.toBeInTheDocument();
    expect(items[1]).toHaveTextContent("Safari en iOS");
    expect(items[1]).toHaveTextContent("hace 1 hora");
    expect(items[1]).toHaveTextContent("187.190.40.7");
  });

  it("revoca una sesión tras confirmar y refresca la lista", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 204 }));
    const user = userEvent.setup();
    render(<SessionsList sessions={SESSIONS} now={NOW} />);

    await user.click(
      screen.getByRole("button", { name: "Cerrar sesión en Safari en iOS" }),
    );
    const dialog = screen.getByRole("alertdialog", {
      name: "¿Cerrar esta sesión?",
    });
    await user.click(
      within(dialog).getByRole("button", { name: "Cerrar sesión" }),
    );

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    const [url, init] = fetchSpy.mock.calls[0] ?? [];
    expect(url).toBe("/api/auth/sessions/s-phone");
    expect(init?.method).toBe("DELETE");
  });

  it("cierra las demás sesiones con DELETE /api/auth/sessions", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 204 }));
    const user = userEvent.setup();
    render(<SessionsList sessions={SESSIONS} now={NOW} />);

    await user.click(
      screen.getByRole("button", { name: "Cerrar las demás sesiones" }),
    );
    await user.click(
      within(
        screen.getByRole("alertdialog", {
          name: "¿Cerrar las demás sesiones?",
        }),
      ).getByRole("button", {
        name: "Cerrar sesión",
      }),
    );

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(fetchSpy.mock.calls[0]?.[0]).toBe("/api/auth/sessions");
  });

  it("sin otras sesiones no ofrece «Cerrar las demás»", () => {
    render(<SessionsList sessions={[SESSIONS[1]!]} now={NOW} />);
    expect(
      screen.getByText("Solo tienes esta sesión activa."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cerrar las demás sesiones" }),
    ).not.toBeInTheDocument();
  });
});
