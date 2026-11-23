import {
  ArrowRightIcon,
  CalendarClockIcon,
  ChartColumnIncreasingIcon,
  FileTextIcon,
  GaugeIcon,
  TargetIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/layout/empty-state";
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
  { label: "Cumplimiento", hint: "Promedio de tus objetivos", icon: GaugeIcon },
  { label: "Indicadores activos", hint: "Asignados a ti", icon: TargetIcon },
  {
    label: "Evaluaciones pendientes",
    hint: "Por revisar",
    icon: CalendarClockIcon,
  },
  { label: "Reportes generados", hint: "En este periodo", icon: FileTextIcon },
] as const;

export default async function DashboardPage() {
  const session = await requireSession();
  const firstName = session.name.trim().split(/\s+/)[0] || session.email;
  const period = periodFormatter.format(new Date());

  return (
    <div className="flex flex-col gap-8">
      <section
        aria-labelledby="welcome-title"
        className="bg-brand-surface relative overflow-hidden rounded-3xl px-6 py-8 text-panel-foreground shadow-raised sm:px-10 sm:py-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-[10%] -bottom-24 h-40 w-[70%] rounded-[100%] border-t-[3px] border-highlight"
        />
        <div className="relative flex max-w-2xl flex-col gap-4">
          <span className="w-fit rounded-full bg-highlight px-3 py-1 text-xs font-semibold text-highlight-foreground first-letter:uppercase">
            {period}
          </span>
          <h1
            id="welcome-title"
            className="text-[2rem] leading-[1.08] font-semibold tracking-[-0.035em] sm:text-[2.5rem]"
          >
            Hola, {firstName}
          </h1>
          <p className="max-w-lg text-base text-panel-muted text-pretty">
            Aquí verás el avance de tus indicadores en cuanto se registren datos
            para este periodo.
          </p>
          <div className="pt-2">
            <Button
              asChild
              size="lg"
              className="h-11 rounded-xl bg-panel-foreground px-5 text-brand shadow-none hover:bg-panel-foreground/90 dark:text-panel-deep"
            >
              <Link href="/settings/profile">
                Revisar mi perfil
                <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section aria-labelledby="kpis-heading" className="flex flex-col gap-4">
        <h2 id="kpis-heading" className="text-lg font-semibold tracking-tight">
          Tus indicadores clave
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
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

      <section aria-labelledby="empty-heading">
        <EmptyState
          id="empty-heading"
          icon={ChartColumnIncreasingIcon}
          illustration="people-chain"
          title="Aún no hay datos"
          description="Cuando tu líder asigne indicadores y metas para este periodo, aparecerán aquí con su avance. Si esperabas verlos, confirma con Gestión Humana que tu usuario esté asociado a un colaborador."
        />
      </section>
    </div>
  );
}
