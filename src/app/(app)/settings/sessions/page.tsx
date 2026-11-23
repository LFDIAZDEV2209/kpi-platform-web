import { RotateCcwIcon, ServerCrashIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { SessionsList } from "@/features/session/components/sessions-list";
import { requestTimestamp } from "@/features/session/format";
import { ApiError } from "@/lib/api/errors";
import { requireSession } from "@/lib/auth/session";
import { listSessions } from "@/lib/auth/sessions";
import { SESSION_CONFIG } from "@/lib/session-config";
import type { AuthSessions } from "@/types/sessions";

export const metadata: Metadata = { title: "Sesiones activas" };

const idleMinutes = Math.round(SESSION_CONFIG.idleMs / 60_000);

export default async function SessionsPage() {
  await requireSession();

  let sessions: AuthSessions | null = null;
  try {
    sessions = await listSessions();
  } catch (error) {
    // Solo errores del API: la redirección a login (sesión expirada) debe propagarse.
    if (!(error instanceof ApiError)) throw error;
  }

  return (
    <>
      <PageHeader
        eyebrow="Cuenta"
        title="Sesiones activas"
        description={`Revisa dónde has iniciado sesión y cierra lo que no reconozcas. Por seguridad, la sesión se cierra tras ${idleMinutes} minutos sin actividad.`}
      />
      {sessions ? (
        <SessionsList sessions={sessions.items} now={requestTimestamp()} />
      ) : (
        <EmptyState
          icon={ServerCrashIcon}
          title="No pudimos cargar tus sesiones"
          description="El servicio no respondió. Inténtalo de nuevo en unos segundos."
          action={
            <Button asChild variant="outline">
              <Link href="/settings/sessions">
                <RotateCcwIcon aria-hidden="true" />
                Reintentar
              </Link>
            </Button>
          }
        />
      )}
    </>
  );
}
