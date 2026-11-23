"use client";

import {
  CircleHelpIcon,
  Loader2Icon,
  LogOutIcon,
  MonitorIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  TabletIcon,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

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
import { Button } from "@/components/ui/button";
import { adminMessageForCode } from "@/features/admin/messages";
import { revokeOtherSessions, revokeSession } from "@/features/session/api";
import { formatRelative, formatSessionDate } from "@/features/session/format";
import {
  describeUserAgent,
  type DeviceKind,
} from "@/features/session/user-agent";
import type { BffResult } from "@/lib/bff/browser";
import { cn } from "@/lib/utils";
import type { AuthSession } from "@/types/sessions";

const DEVICE_ICON: Record<DeviceKind, LucideIcon> = {
  desktop: MonitorIcon,
  mobile: SmartphoneIcon,
  tablet: TabletIcon,
  unknown: CircleHelpIcon,
};

type Pending =
  { kind: "one"; session: AuthSession } | { kind: "others" } | null;

/** Orden: la sesión actual primero y el resto por actividad más reciente. */
export function sortSessions(sessions: readonly AuthSession[]): AuthSession[] {
  return [...sessions].sort((a, b) => {
    if (a.current !== b.current) return a.current ? -1 : 1;
    const at = new Date(a.lastUsedAt ?? a.createdAt).getTime();
    const bt = new Date(b.lastUsedAt ?? b.createdAt).getTime();
    return bt - at;
  });
}

export function SessionsList({
  sessions,
  now,
}: {
  sessions: readonly AuthSession[];
  now: number;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<Pending>(null);
  const [busy, startTransition] = useTransition();
  const ordered = sortSessions(sessions);
  const others = ordered.filter((session) => !session.current);

  function run(action: () => Promise<BffResult<undefined>>, success: string) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error("No pudimos cerrar la sesión", {
          description: adminMessageForCode(result.error.code),
        });
        return;
      }
      toast.success(success);
      setPending(null);
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="sessions-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="sessions-title"
            className="text-lg font-semibold tracking-tight"
          >
            Dispositivos con sesión abierta
          </h2>
          <p className="text-sm text-muted-foreground">
            {others.length === 0
              ? "Solo tienes esta sesión activa."
              : others.length === 1
                ? "Hay 1 sesión activa más además de esta."
                : `Hay ${others.length} sesiones activas más además de esta.`}
          </p>
        </div>
        {others.length > 0 ? (
          <Button
            variant="outline"
            onClick={() => setPending({ kind: "others" })}
            disabled={busy}
          >
            <LogOutIcon aria-hidden="true" />
            Cerrar las demás sesiones
          </Button>
        ) : null}
      </div>

      <ul className="flex flex-col gap-3" aria-label="Sesiones activas">
        {ordered.map((session) => {
          const device = describeUserAgent(session.userAgent);
          const Icon = DEVICE_ICON[device.kind];
          return (
            <li
              key={session.id}
              className={cn(
                "flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:p-5",
                session.current && "border-primary/30 ring-1 ring-primary/15",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-xl",
                  session.current
                    ? "bg-primary text-primary-foreground"
                    : "bg-accent text-primary",
                )}
              >
                <Icon className="size-5" strokeWidth={1.75} />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{device.label}</span>
                  {session.current ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-highlight px-2 py-0.5 text-xs font-semibold text-highlight-foreground">
                      <ShieldCheckIcon
                        aria-hidden="true"
                        className="size-3.5"
                      />
                      Esta sesión
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-muted-foreground">
                  Última actividad{" "}
                  <time dateTime={session.lastUsedAt ?? session.createdAt}>
                    {formatRelative(
                      session.lastUsedAt ?? session.createdAt,
                      now,
                    )}
                  </time>
                  {session.ipAddress ? (
                    <>
                      {" · IP "}
                      <span className="font-mono text-xs">
                        {session.ipAddress}
                      </span>
                    </>
                  ) : null}
                </p>
                <p className="text-xs text-muted-foreground">
                  Iniciada el{" "}
                  <time dateTime={session.createdAt}>
                    {formatSessionDate(session.createdAt)}
                  </time>
                </p>
              </div>
              {session.current ? null : (
                <Button
                  variant="outline"
                  className="self-start sm:self-center"
                  onClick={() => setPending({ kind: "one", session })}
                  disabled={busy}
                  aria-label={`Cerrar sesión en ${device.label}`}
                >
                  <LogOutIcon aria-hidden="true" />
                  Cerrar sesión
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => !open && !busy && setPending(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.kind === "others"
                ? "¿Cerrar las demás sesiones?"
                : "¿Cerrar esta sesión?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.kind === "others"
                ? "Se cerrará la sesión en todos los dispositivos excepto en este. Tendrán que iniciar sesión de nuevo."
                : pending?.kind === "one"
                  ? `Se cerrará la sesión en ${describeUserAgent(pending.session.userAgent).label}. Tendrá que iniciar sesión de nuevo.`
                  : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busy}
              onClick={(event) => {
                event.preventDefault();
                if (pending?.kind === "others") {
                  run(revokeOtherSessions, "Cerramos las demás sesiones");
                } else if (pending?.kind === "one") {
                  const id = pending.session.id;
                  run(() => revokeSession(id), "Sesión cerrada");
                }
              }}
            >
              {busy ? (
                <Loader2Icon aria-hidden="true" className="animate-spin" />
              ) : null}
              Cerrar sesión
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
