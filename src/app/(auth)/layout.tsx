import Link from "next/link";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { BrandTrace } from "@/features/auth/components/brand-trace";

const VALUE_PROPS = [
  {
    title: "Objetivos con criterio único",
    body: "Cada indicador con definición, responsable y meta explícitos.",
  },
  {
    title: "Seguimiento por periodo",
    body: "Avance visible por equipo y colaborador, sin hojas de cálculo sueltas.",
  },
  {
    title: "Decisiones con evidencia",
    body: "Reportes trazables para evaluaciones y revisiones de desempeño.",
  },
] as const;

/**
 * Layout de autenticación: panel de marca (desktop) + formulario.
 * En móvil colapsa a una columna con la marca arriba del formulario.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside
        aria-label="Acerca de la plataforma"
        className="relative hidden overflow-hidden border-r border-panel-line bg-panel text-panel-foreground lg:flex lg:flex-col"
      >
        <div
          aria-hidden="true"
          className="bg-grid absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
        />
        <div className="relative flex flex-1 flex-col justify-between gap-12 p-10 xl:p-14">
          <Link
            href="/"
            className="w-fit rounded-md outline-none focus-visible:ring-3 focus-visible:ring-panel-signal/60"
          >
            <BrandMark tone="inverse" />
          </Link>

          <div className="flex max-w-md flex-col gap-10">
            <div className="flex flex-col gap-4">
              <p className="font-mono text-xs tracking-[0.2em] text-panel-muted uppercase">
                Gestión de desempeño · PeopleNet
              </p>
              <p className="text-3xl leading-[1.15] font-semibold tracking-tight text-balance xl:text-[2.5rem]">
                Cada objetivo, medido con la misma vara.
              </p>
            </div>
            <ol className="flex flex-col gap-5">
              {VALUE_PROPS.map((item, index) => (
                <li
                  key={item.title}
                  className="grid grid-cols-[2.25rem_1fr] gap-x-3"
                >
                  <span className="pt-0.5 font-mono text-xs text-panel-signal tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-medium">{item.title}</span>
                    <span className="text-sm text-panel-muted">
                      {item.body}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-col gap-6">
            <BrandTrace />
            <p className="text-xs text-panel-muted">
              © PeopleNet. Uso interno.
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="flex items-center justify-between px-5 py-4 sm:px-8">
          <Link
            href="/"
            className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:invisible"
          >
            <BrandMark />
          </Link>
          <ThemeToggle />
        </header>
        <main
          id="main"
          className="flex flex-1 items-start justify-center px-5 pt-10 pb-16 sm:px-8 lg:items-center lg:pt-4"
        >
          <div className="animate-rise w-full max-w-[25rem]">{children}</div>
        </main>
      </div>
    </div>
  );
}
