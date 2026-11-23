import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  IdleController,
  parseSessionMessage,
  type IdlePhase,
} from "@/features/session/idle-controller";
import { createFakeBus } from "./fake-channel";

const MIN = 60_000;
const IDLE = 30 * MIN;
const WARN = 2 * MIN;

function makeTab(bus = createFakeBus()) {
  const phases: IdlePhase[] = [];
  const remoteLogouts: string[] = [];
  const controller = new IdleController({
    idleMs: IDLE,
    warnMs: WARN,
    channel: bus.connect(),
    onPhaseChange: (phase) => phases.push(phase),
    onRemoteLogout: (reason) => remoteLogouts.push(reason),
  });
  return { controller, phases, remoteLogouts, bus };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-23T17:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("IdleController", () => {
  it("avisa a los 28 min y expira a los 30 min sin actividad", () => {
    const { controller, phases } = makeTab();
    controller.start();

    vi.advanceTimersByTime(28 * MIN - 1);
    expect(controller.getPhase()).toBe("active");

    vi.advanceTimersByTime(1);
    expect(phases).toEqual(["warning"]);
    expect(controller.getDeadline()).toBe(Date.now() + WARN);

    vi.advanceTimersByTime(WARN);
    expect(phases).toEqual(["warning", "expired"]);
  });

  it("la actividad reinicia el plazo y se difunde con throttle de 5 s", () => {
    const { controller, phases, bus } = makeTab();
    controller.start();

    vi.advanceTimersByTime(20 * MIN);
    controller.recordActivity();
    controller.recordActivity();
    vi.advanceTimersByTime(1_000);
    controller.recordActivity();

    expect(
      bus.sent.filter((message) => message.type === "activity"),
    ).toHaveLength(1);

    vi.advanceTimersByTime(27 * MIN);
    expect(phases).toEqual([]);
    vi.advanceTimersByTime(1 * MIN);
    expect(phases).toEqual(["warning"]);
  });

  it("durante el aviso la actividad pasiva no lo cierra; extend() sí", () => {
    const { controller, phases, bus } = makeTab();
    controller.start();
    vi.advanceTimersByTime(28 * MIN);
    expect(controller.getPhase()).toBe("warning");

    controller.recordActivity();
    expect(controller.getPhase()).toBe("warning");

    controller.extend();
    expect(controller.getPhase()).toBe("active");
    expect(phases).toEqual(["warning", "active"]);
    expect(bus.sent.at(-1)).toMatchObject({ type: "refresh" });
  });

  it("al volver de una pestaña oculta evalúa el tiempo transcurrido", () => {
    const { controller, phases } = makeTab();
    controller.start();
    controller.pause();

    vi.advanceTimersByTime(40 * MIN);
    expect(phases).toEqual([]);

    controller.resume();
    expect(phases).toEqual(["expired"]);
  });

  it("stop() limpia el temporizador", () => {
    const { controller, phases } = makeTab();
    controller.start();
    controller.stop();
    vi.advanceTimersByTime(60 * MIN);
    expect(phases).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("IdleController entre pestañas", () => {
  it("la actividad en una pestaña evita el aviso en otra", () => {
    const bus = createFakeBus();
    const a = makeTab(bus);
    const b = makeTab(bus);
    a.controller.start();
    b.controller.start();

    vi.advanceTimersByTime(25 * MIN);
    a.controller.recordActivity();
    vi.advanceTimersByTime(4 * MIN);

    expect(a.controller.getPhase()).toBe("active");
    expect(b.controller.getPhase()).toBe("active");
  });

  it("un refresh en una pestaña cierra el aviso en las demás sin otro refresh", () => {
    const bus = createFakeBus();
    const a = makeTab(bus);
    const b = makeTab(bus);
    a.controller.start();
    b.controller.start();
    vi.advanceTimersByTime(28 * MIN);
    expect(b.controller.getPhase()).toBe("warning");

    a.controller.extend();

    expect(b.controller.getPhase()).toBe("active");
    expect(
      bus.sent.filter((message) => message.type === "refresh"),
    ).toHaveLength(1);
  });

  it("el logout de una pestaña saca a las demás sin repetir la llamada", () => {
    const bus = createFakeBus();
    const a = makeTab(bus);
    const b = makeTab(bus);
    a.controller.start();
    b.controller.start();

    a.controller.announceLogout("idle");

    expect(b.remoteLogouts).toEqual(["idle"]);
    expect(a.remoteLogouts).toEqual([]);
    vi.advanceTimersByTime(60 * MIN);
    expect(b.phases).toEqual([]);
  });
});

describe("parseSessionMessage", () => {
  it("valida mensajes externos", () => {
    expect(parseSessionMessage({ type: "activity", at: 1 })).toEqual({
      type: "activity",
      at: 1,
    });
    expect(parseSessionMessage({ type: "logout", reason: "idle" })).toEqual({
      type: "logout",
      reason: "idle",
    });
    expect(parseSessionMessage({ type: "logout", reason: "hack" })).toBeNull();
    expect(parseSessionMessage({ type: "activity", at: "1" })).toBeNull();
    expect(parseSessionMessage("logout")).toBeNull();
    expect(parseSessionMessage(null)).toBeNull();
  });
});
