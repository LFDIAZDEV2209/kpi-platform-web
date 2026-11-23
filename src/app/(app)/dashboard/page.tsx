import {
  CalendarClockIcon,
  FileTextIcon,
  GaugeIcon,
  TargetIcon,
  UserRoundIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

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

      <section
        aria-labelledby="empty-heading"
        className="mt-8 flex flex-col items-center gap-5 rounded-xl border border-dashed px-6 py-14 text-center"
      >
        <svg
          viewBox="0 0 120 48"
          aria-hidden="true"
          className="h-12 w-30 text-muted-foreground/50"
          fill="none"
        >
          <line x1="0" y1="44" x2="120" y2="44" stroke="currentColor" />
          <line
            x1="0"
            y1="14"
            x2="120"
            y2="14"
            stroke="currentColor"
            strokeDasharray="3 5"
          />
          <rect
            x="14"
            y="30"
            width="12"
            height="14"
            rx="2"
            fill="currentColor"
            opacity="0.35"
          />
          <rect
            x="36"
            y="24"
            width="12"
            height="20"
            rx="2"
            fill="currentColor"
            opacity="0.35"
          />
          <rect
            x="58"
            y="34"
            width="12"
            height="10"
            rx="2"
            fill="currentColor"
            opacity="0.35"
          />
          <rect
            x="80"
            y="20"
            width="12"
            height="24"
            rx="2"
            fill="currentColor"
            opacity="0.35"
          />
          <circle cx="104" cy="14" r="3" className="fill-brand" />
        </svg>
        <div className="flex max-w-md flex-col gap-2">
          <h2 id="empty-heading" className="text-base font-semibold">
            Aún no hay datos
          </h2>
          <p className="text-sm text-muted-foreground text-pretty">
            Cuando tu organización registre indicadores y metas para este
            periodo, aparecerán aquí con su avance. Mientras tanto, revisa que
            tu perfil esté al día.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/settings/profile">
            <UserRoundIcon aria-hidden="true" />
            Revisar mi perfil
          </Link>
        </Button>
      </section>
    </>
  );
}
