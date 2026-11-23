"use client";

import { Loader2Icon, LogOutIcon, TimerIcon } from "lucide-react";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  IdleController,
  createBroadcastSessionChannel,
  type IdlePhase,
  type SessionChannel,
} from "@/features/session/idle-controller";
import { redirectToLogin } from "@/lib/auth/client-session";
import type { SessionEndReason } from "@/lib/auth/reasons";
import { bffRequest } from "@/lib/bff/browser";
import { SESSION_CONFIG, type SessionConfig } from "@/lib/session-config";

const ACTIVITY_EVENTS = [
  "pointerdown",
  "keydown",
  "wheel",
  "touchstart",
  "scroll",
] as const;

type SessionActivityProviderProps = {
  children: ReactNode;
  config?: SessionConfig;
  /** Inyectable para tests; por defecto BroadcastChannel("kpi-session"). */
  createChannel?: () => SessionChannel;
};

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Cierre de sesión por inactividad, coordinado entre pestañas.
 * - Actividad real (pointer, teclado, rueda, touch, scroll, volver a la pestaña) reinicia el plazo.
 * - Aviso `warnMs` antes con cuenta regresiva: "Seguir conectado" renueva vía `/api/auth/refresh`.
 * - Al vencer: `POST /api/auth/logout` y `/login?reason=idle`. Otras pestañas salen sin repetir
 *   la llamada (mensaje `logout`) y un refresh en una pestaña cierra el aviso en todas (`refresh`).
 */
export function SessionActivityProvider({
  children,
  config = SESSION_CONFIG,
  createChannel = createBroadcastSessionChannel,
}: SessionActivityProviderProps) {
  const controllerRef = useRef<IdleController | null>(null);
  const endingRef = useRef(false);
  const refreshingRef = useRef(false);
  const stayButtonRef = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<IdlePhase>("active");
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState(config.warnMs);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function endSession(reason: SessionEndReason) {
    if (endingRef.current) return;
    endingRef.current = true;
    controllerRef.current?.announceLogout(reason);
    // Best effort: aunque falle la red, el redirect a login deja la UI sin datos del usuario.
    await bffRequest("/api/auth/logout");
    redirectToLogin(reason);
  }

  const handlePhase = useEffectEvent(
    (next: IdlePhase, nextDeadline: number) => {
      setPhase(next);
      setDeadline(nextDeadline);
      if (next === "warning") {
        setError(null);
        setRemaining(nextDeadline - Date.now());
      }
      if (next === "expired") void endSession("idle");
    },
  );

  const handleRemoteLogout = useEffectEvent((reason: SessionEndReason) => {
    endingRef.current = true;
    redirectToLogin(reason);
  });

  useEffect(() => {
    const channel = createChannel();
    const controller = new IdleController({
      idleMs: config.idleMs,
      warnMs: config.warnMs,
      channel,
      onPhaseChange: (next, nextDeadline) => handlePhase(next, nextDeadline),
      onRemoteLogout: (reason) => handleRemoteLogout(reason),
    });
    controllerRef.current = controller;
    controller.start();
    // Marca observable (diagnóstico y e2e): el vigilante de inactividad está activo.
    document.documentElement.dataset.sessionWatch = "active";

    const onActivity = () => controller.recordActivity();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        controller.pause();
      } else {
        controller.resume();
        controller.recordActivity();
      }
    };
    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, onActivity, {
        passive: true,
        capture: true,
      });
    }
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, onActivity, { capture: true });
      }
      document.removeEventListener("visibilitychange", onVisibility);
      controller.stop();
      channel.close();
      delete document.documentElement.dataset.sessionWatch;
      controllerRef.current = null;
    };
  }, [config.idleMs, config.warnMs, createChannel]);

  // Cuenta regresiva solo mientras el aviso está visible.
  useEffect(() => {
    if (phase !== "warning") return;
    const tick = () => setRemaining(deadline - Date.now());
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [phase, deadline]);

  async function stayConnected() {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setRefreshing(true);
    setError(null);
    const result = await bffRequest("/api/auth/refresh");
    refreshingRef.current = false;
    setRefreshing(false);
    if (result.ok) {
      controllerRef.current?.extend();
      return;
    }
    if (result.error.status === 401) {
      void endSession("expired");
      return;
    }
    setError(
      "No pudimos renovar tu sesión. Revisa tu conexión e inténtalo de nuevo.",
    );
  }

  const countdown = formatCountdown(remaining);

  return (
    <>
      {children}
      <AlertDialog open={phase === "warning"}>
        <AlertDialogContent
          onOpenAutoFocus={(event) => {
            // Foco inicial en la opción segura y más probable: seguir conectado.
            event.preventDefault();
            stayButtonRef.current?.focus();
          }}
        >
          <AlertDialogHeader>
            <span
              aria-hidden="true"
              className="mb-1 flex size-11 items-center justify-center rounded-xl bg-highlight/25 text-foreground"
            >
              <TimerIcon className="size-5" strokeWidth={1.75} />
            </span>
            <AlertDialogTitle>¿Sigues ahí?</AlertDialogTitle>
            <AlertDialogDescription>
              Por seguridad cerraremos tu sesión por inactividad en{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {countdown}
              </span>
              .
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={refreshing}
              onClick={(event) => {
                event.preventDefault();
                void endSession("logout");
              }}
            >
              <LogOutIcon aria-hidden="true" />
              Cerrar sesión
            </AlertDialogCancel>
            <AlertDialogAction
              ref={stayButtonRef}
              disabled={refreshing}
              onClick={(event) => {
                event.preventDefault();
                void stayConnected();
              }}
            >
              {refreshing ? (
                <Loader2Icon aria-hidden="true" className="animate-spin" />
              ) : null}
              Seguir conectado
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
