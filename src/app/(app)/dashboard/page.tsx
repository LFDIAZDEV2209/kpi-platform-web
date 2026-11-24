import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CalendarClockIcon,
  CalendarDaysIcon,
  FileTextIcon,
  FileUpIcon,
  GaugeIcon,
  MailIcon,
  MonitorSmartphoneIcon,
  TargetIcon,
  UserCogIcon,
  UserRoundIcon,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ActivityPanel } from "@/features/dashboard/components/activity-panel";
import {
  KpiCard,
  type KpiTone,
} from "@/features/dashboard/components/kpi-card";
import { adminCapabilities } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

/** Zona horaria de producto (es-MX) para textos de fecha generados en servidor. */
const periodFormatter = new Intl.DateTimeFormat("es-MX", {
  month: "long",
  year: "numeric",
  timeZone: "America/Mexico_City",
});

const KPI_PLACEHOLDERS: ReadonlyArray<{
  label: string;
  hint: string;
  icon: LucideIcon;
  tone: KpiTone;
}> = [
  {
    label: "Cumplimiento",
    hint: "Promedio de tus objetivos",
    icon: GaugeIcon,
    tone: "blue",
  },
  {
    label: "Indicadores activos",
    hint: "Asignados a ti",
    icon: TargetIcon,
    tone: "green",
  },
  {
    label: "Evaluaciones pendientes",
    hint: "Por revisar",
    icon: CalendarClockIcon,
    tone: "yellow",
  },
  {
    label: "Reportes generados",
    hint: "En este periodo",
    icon: FileTextIcon,
    tone: "cyan",
  },
];

type QuickAction = {
  href: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  tone: KpiTone;
};

const TILE: Record<KpiTone, string> = {
  blue: "bg-tile-blue text-tile-blue-foreground",
  green: "bg-tile-green text-tile-green-foreground",
  yellow: "bg-tile-yellow text-tile-yellow-foreground",
  cyan: "bg-tile-cyan text-tile-cyan-foreground",
};

export default async function DashboardPage() {
  const session = await requireSession();
  const firstName = session.name.trim().split(/\s+/)[0] || session.email;
  const period = periodFormatter.format(new Date());
  const can = adminCapabilities(session);

  const actions: QuickAction[] = [
    {
      href: "/settings/profile",
      label: "Mi perfil",
      hint: "Datos y contraseña",
      icon: UserRoundIcon,
      tone: "blue",
    },
    {
      href: "/settings/sessions",
      label: "Sesiones activas",
      hint: "Dispositivos conectados",
      icon: MonitorSmartphoneIcon,
      tone: "cyan",
    },
    ...(can.canReadUsers
      ? [
          {
            href: "/admin/users",
            label: "Usuarios",
            hint: "Altas, roles y accesos",
            icon: UserCogIcon,
            tone: "green" as const,
          },
        ]
      : []),
    ...(can.canImportUsers
      ? [
          {
            href: "/admin/users/import",
            label: "Importar",
            hint: "Carga masiva por CSV",
            icon: FileUpIcon,
            tone: "yellow" as const,
          },
        ]
      : []),
    ...(can.canSendNotifications
      ? [
          {
            href: "/admin/notifications",
            label: "Correos",
            hint: "Avisos masivos",
            icon: MailIcon,
            tone: "blue" as const,
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-8">
      <section
        aria-labelledby="welcome-title"
        className="bg-brand-surface relative isolate overflow-hidden rounded-3xl text-panel-foreground shadow-raised"
      >
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 -z-10 w-full opacity-25 md:w-[62%] md:opacity-100 md:[mask-image:linear-gradient(to_right,transparent,black_45%)]"
        >
          <Image
            src="/images/people/team.jpg"
            alt=""
            fill
            priority
            sizes="(min-width: 1280px) 720px, (min-width: 768px) 60vw, 100vw"
            className="object-cover object-[70%_30%]"
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 left-[-10%] -z-10 h-40 w-[70%] rounded-[100%] border-t-[3px] border-highlight"
        />
        <div className="flex max-w-xl flex-col gap-4 px-6 pt-9 pb-12 sm:px-10 sm:pt-12 sm:pb-14 md:max-w-[min(36rem,46%)]">
          <p className="flex items-center gap-2 text-sm font-medium text-panel-muted">
            <CalendarDaysIcon
              aria-hidden="true"
              className="size-4 text-highlight"
            />
            <span className="first-letter:uppercase">
              {period}
              {session.tenantName ? `, ${session.tenantName}` : null}
            </span>
          </p>
          <h1
            id="welcome-title"
            className="text-[2.1rem] leading-[1.05] font-semibold tracking-[-0.035em] sm:text-[2.75rem]"
          >
            Hola, {firstName}
          </h1>
          <p className="max-w-md text-base text-panel-foreground/85 text-pretty">
            Aquí verás el avance de tus indicadores en cuanto se registren datos
            para este periodo.
          </p>
          <div className="pt-2">
            <Button
              asChild
              size="lg"
              className="group/cta h-11 rounded-xl bg-panel-foreground px-5 text-brand shadow-none hover:bg-panel-foreground/90 dark:text-panel-deep"
            >
              <Link href="/settings/profile">
                Revisar mi perfil
                <ArrowRightIcon
                  aria-hidden="true"
                  data-icon="inline-end"
                  className="transition-transform duration-200 ease-out group-hover/cta:translate-x-0.5"
                />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="quick-actions-title"
        className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-soft sm:px-5"
      >
        <h2
          id="quick-actions-title"
          className="text-sm font-semibold text-brand"
        >
          Accesos rápidos
        </h2>
        <ul className="flex flex-wrap gap-2">
          {actions.map(({ href, label, hint, icon: Icon, tone }) => (
            <li key={href}>
              <Link
                href={href}
                title={hint}
                className="group flex h-11 items-center gap-2.5 rounded-xl border bg-background/60 pr-3 pl-1.5 text-sm font-medium outline-none transition-[background-color,border-color,box-shadow] duration-200 ease-out hover:border-primary/35 hover:bg-accent/60 hover:shadow-soft focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg",
                    TILE[tone],
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.85} />
                </span>
                {label}
                <ArrowUpRightIcon
                  aria-hidden="true"
                  className="size-3.5 text-muted-foreground transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                />
              </Link>
            </li>
          ))}
        </ul>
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
                tone={kpi.tone}
                value={null}
              />
            </li>
          ))}
        </ul>
      </section>

      <ActivityPanel />
    </div>
  );
}
