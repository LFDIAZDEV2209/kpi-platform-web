import type { SessionEndReason } from "@/lib/auth/reasons";

/**
 * Controlador de inactividad, sin React ni DOM, para poder probarlo con fake timers.
 *
 * Modelo: `lastActivity` (epoch ms) compartido entre pestañas vía un canal (BroadcastChannel).
 * - `active`  → hasta `idleMs - warnMs` sin actividad.
 * - `warning` → aviso con cuenta regresiva; la actividad pasiva NO lo cierra (hay que elegir).
 * - `expired` → `idleMs` sin actividad: la UI cierra sesión.
 * Un solo `setTimeout` reprogramado al siguiente umbral; la actividad solo actualiza la marca
 * (barato) y difunde/reprograma como máximo cada `throttleMs`.
 */

export type IdlePhase = "active" | "warning" | "expired";

export type SessionMessage =
  | { type: "activity"; at: number }
  | { type: "refresh"; at: number }
  | { type: "logout"; reason: SessionEndReason };

export interface SessionChannel {
  post(message: SessionMessage): void;
  subscribe(listener: (message: SessionMessage) => void): () => void;
  close(): void;
}

export type IdleControllerOptions = {
  idleMs: number;
  warnMs: number;
  throttleMs?: number;
  now?: () => number;
  channel?: SessionChannel;
  /** Cambio de fase. `deadline` = momento del cierre por inactividad (epoch ms). */
  onPhaseChange: (phase: IdlePhase, deadline: number) => void;
  /** Otra pestaña cerró sesión: esta debe salir sin volver a llamar al API. */
  onRemoteLogout: (reason: SessionEndReason) => void;
};

export const DEFAULT_THROTTLE_MS = 5_000;

export class IdleController {
  private readonly idleMs: number;
  private readonly warnMs: number;
  private readonly throttleMs: number;
  private readonly now: () => number;
  private readonly channel: SessionChannel | undefined;
  private readonly onPhaseChange: IdleControllerOptions["onPhaseChange"];
  private readonly onRemoteLogout: IdleControllerOptions["onRemoteLogout"];

  private lastActivity: number;
  private lastBroadcast = Number.NEGATIVE_INFINITY;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private phase: IdlePhase = "active";
  private paused = false;
  private stopped = true;
  private unsubscribe: (() => void) | null = null;

  constructor(options: IdleControllerOptions) {
    this.idleMs = options.idleMs;
    this.warnMs = Math.min(options.warnMs, options.idleMs);
    this.throttleMs = options.throttleMs ?? DEFAULT_THROTTLE_MS;
    this.now = options.now ?? Date.now;
    this.channel = options.channel;
    this.onPhaseChange = options.onPhaseChange;
    this.onRemoteLogout = options.onRemoteLogout;
    this.lastActivity = this.now();
  }

  start(): void {
    if (!this.stopped) return;
    this.stopped = false;
    this.lastActivity = this.now();
    this.unsubscribe =
      this.channel?.subscribe((message) => this.handleMessage(message)) ?? null;
    this.schedule();
  }

  stop(): void {
    this.stopped = true;
    this.clearTimer();
    this.unsubscribe?.();
    this.unsubscribe = null;
  }

  getPhase(): IdlePhase {
    return this.phase;
  }

  getDeadline(): number {
    return this.lastActivity + this.idleMs;
  }

  /** Actividad real del usuario en esta pestaña. Ignorada durante el aviso o tras expirar. */
  recordActivity(): void {
    if (this.stopped || this.phase !== "active") return;
    const at = this.now();
    this.lastActivity = at;
    if (at - this.lastBroadcast >= this.throttleMs) {
      this.lastBroadcast = at;
      this.channel?.post({ type: "activity", at });
      this.schedule();
    }
  }

  /** La sesión se renovó ("Seguir conectado"): reinicia y avisa a las demás pestañas. */
  extend(): void {
    if (this.stopped) return;
    const at = this.now();
    this.lastActivity = at;
    this.lastBroadcast = at;
    this.channel?.post({ type: "refresh", at });
    this.schedule();
  }

  /** Esta pestaña cerró sesión: avisa a las demás y deja de contar. */
  announceLogout(reason: SessionEndReason): void {
    this.channel?.post({ type: "logout", reason });
    this.stop();
  }

  /** Pestaña oculta: no hay timers corriendo (los navegadores los congelan de todos modos). */
  pause(): void {
    this.paused = true;
    this.clearTimer();
  }

  /** Pestaña visible: evalúa el tiempo transcurrido (el tiempo oculto cuenta como inactivo). */
  resume(): void {
    if (this.stopped) return;
    this.paused = false;
    this.schedule();
  }

  private handleMessage(message: SessionMessage): void {
    if (this.stopped) return;
    switch (message.type) {
      case "activity":
        if (message.at > this.lastActivity) this.lastActivity = message.at;
        // Actividad en otra pestaña cierra un aviso pendiente aquí.
        if (this.phase === "warning") this.schedule();
        return;
      case "refresh":
        this.lastActivity = Math.max(this.lastActivity, message.at);
        this.schedule();
        return;
      case "logout":
        this.stop();
        this.onRemoteLogout(message.reason);
        return;
    }
  }

  private schedule(): void {
    this.clearTimer();
    if (this.stopped) return;
    const elapsed = this.now() - this.lastActivity;
    const warnAt = this.idleMs - this.warnMs;

    let next: IdlePhase;
    let wait: number | null;
    if (elapsed >= this.idleMs) {
      next = "expired";
      wait = null;
    } else if (elapsed >= warnAt) {
      next = "warning";
      wait = this.idleMs - elapsed;
    } else {
      next = "active";
      wait = warnAt - elapsed;
    }

    this.setPhase(next);
    if (wait !== null && !this.paused) {
      this.timer = setTimeout(() => this.schedule(), wait);
    }
  }

  private setPhase(phase: IdlePhase): void {
    if (phase === this.phase && phase === "active") return;
    const changed = phase !== this.phase;
    this.phase = phase;
    if (changed) this.onPhaseChange(phase, this.getDeadline());
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}

/** Canal entre pestañas con BroadcastChannel; sin soporte (o SSR) degrada a no-op. */
export function createBroadcastSessionChannel(
  name = "kpi-session",
): SessionChannel {
  if (typeof BroadcastChannel === "undefined") {
    return {
      post: () => undefined,
      subscribe: () => () => undefined,
      close: () => undefined,
    };
  }
  const channel = new BroadcastChannel(name);
  return {
    post: (message) => channel.postMessage(message),
    subscribe: (listener) => {
      const handler = (event: MessageEvent<unknown>) => {
        const message = parseSessionMessage(event.data);
        if (message) listener(message);
      };
      channel.addEventListener("message", handler);
      return () => channel.removeEventListener("message", handler);
    },
    close: () => channel.close(),
  };
}

/** Los mensajes entre pestañas son entrada externa: se validan antes de usarlos. */
export function parseSessionMessage(data: unknown): SessionMessage | null {
  if (typeof data !== "object" || data === null || !("type" in data))
    return null;
  const record: { type?: unknown; at?: unknown; reason?: unknown } = data;
  if (
    (record.type === "activity" || record.type === "refresh") &&
    typeof record.at === "number"
  ) {
    return { type: record.type, at: record.at };
  }
  if (
    record.type === "logout" &&
    (record.reason === "idle" ||
      record.reason === "expired" ||
      record.reason === "logout")
  ) {
    return { type: "logout", reason: record.reason };
  }
  return null;
}
