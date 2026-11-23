import {
  CalendarClockIcon,
  ChartColumnIncreasingIcon,
  FileTextIcon,
  GaugeIcon,
  TargetIcon,
  UserRoundIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { KpiCard } from "@/features/dashboard/components/kpi-card";
import { requireSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

/** Zona horaria de producto (es-MX) para textos de fecha generados en servidor. */
const periodFormatter = new Intl.DateTimeFormat("es-MX", {
  month: "long",
  year: "numeric",
  timeZone: "America/Mexico_City",
});

const KPI_PLACEHOLDERS = [
  {
    label: "Cumplimiento",
    hint: "promedio de objetivos",
    icon: GaugeIcon,
  },
  { label: "Indicadores activos", hint: "asignados a ti", icon: TargetIcon },
  {
    label: "Evaluaciones pendientes",
    hint: "por revisar",
    icon: CalendarClockIcon,
  },
  { label: "Reportes generados", hint: "este periodo", icon: FileTextIcon },
] as const;

export default async function DashboardPage() {
  const session = await requireSession();
  const firstName = session.name.trim().split(/\s+/)[0] || session.email;
  const period = periodFormatter.format(new Date());

  return (
    <>
      <PageHeader
        eyebrow={`Resumen · ${period}`}
        title={`Hola, ${firstName}`}
        description="Aquí verás el avance de tus indicadores en cuanto se registren datos para este periodo."
      />

      <section aria-labelledby="kpis-heading" className="flex flex-col gap-4">
        <h2 id="kpis-heading" className="sr-only">
          Indicadores clave
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {KPI_PLACEHOLDERS.map((kpi) => (
            <li key={kpi.label} className="grid">
              <KpiCard
                label={kpi.label}
                hint={kpi.hint}
                icon={kpi.icon}
                value={null}
              />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="empty-heading" className="mt-8">
        <EmptyState
          id="empty-heading"
          icon={ChartColumnIncreasingIcon}
          title="Aún no hay datos"
          description="Cuando tu organización registre indicadores y metas para este periodo, aparecerán aquí con su avance. Mientras tanto, revisa que tu perfil esté al día."
          action={
            <Button asChild variant="outline">
              <Link href="/settings/profile">
                <UserRoundIcon aria-hidden="true" />
                Revisar mi perfil
              </Link>
            </Button>
          }
        />
      </section>
    </>
  );
}
