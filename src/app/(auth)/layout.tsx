import { ClipboardCheckIcon, ChartLineIcon, TargetIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { cn } from "@/lib/utils";

const VALUE_PROPS = [
  {
    icon: TargetIcon,
    title: "Metas claras",
    body: "Cada indicador con meta, responsable y periodo.",
  },
  {
    icon: ChartLineIcon,
    title: "Avance visible",
    body: "Tu progreso y el de tu equipo en un solo lugar.",
  },
  {
    icon: ClipboardCheckIcon,
    title: "Evaluaciones con evidencia",
    body: "Revisiones de desempeño basadas en datos.",
  },
] as const;

function Claim({ className }: { className?: string }) {
  return (
    <p className={className}>
      Tus metas.
      <br />
      Todo <span className="text-highlight">más claro.</span>
    </p>
  );
}

/** Arco amarillo de acento (borde superior de una elipse en CSS), eco de la onda del login legacy. */
function AccentArc({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute left-[-15%] h-40 w-[130%] rounded-[100%] border-t-[3px] border-highlight",
        className,
      )}
    />
  );
}

/**
 * Layout de autenticación PeopleNet.
 * Desktop: panel azul de marca (claim + propuestas de valor) y formulario en card blanca.
 * Móvil: banda azul compacta con marca y claim; el formulario sube como hoja blanca.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside
        aria-label="Acerca de la plataforma"
        className="bg-brand-surface relative hidden overflow-hidden text-panel-foreground lg:flex lg:flex-col"
      >
        <div className="relative z-10 flex flex-1 flex-col gap-12 p-10 xl:p-14">
          <Link
            href="/"
            className="w-fit rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-highlight/70"
          >
            <BrandMark tone="inverse" size="lg" priority />
          </Link>

          <div className="flex max-w-md flex-col gap-10 pt-6 xl:pt-12">
            <div className="flex flex-col gap-5">
              <span className="w-fit rounded-full bg-highlight px-3 py-1 text-xs font-semibold text-highlight-foreground">
                Gestión del desempeño
              </span>
              <Claim className="text-[2.6rem] leading-[1.05] font-semibold tracking-[-0.035em] xl:text-5xl" />
              <p className="max-w-sm text-base text-panel-muted">
                Indicadores, avance y evaluaciones de tu organización, con
                criterios compartidos.
              </p>
            </div>

            <ul className="flex flex-col gap-5">
              {VALUE_PROPS.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex items-start gap-4">
                  <span
                    aria-hidden="true"
                    className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-panel-foreground/12 ring-1 ring-panel-foreground/15"
                  >
                    <Icon className="size-5" strokeWidth={1.75} />
                  </span>
                  <span className="flex flex-col gap-0.5 pt-0.5">
                    <span className="text-[0.95rem] font-semibold">
                      {title}
                    </span>
                    <span className="text-sm text-panel-muted">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-auto text-xs text-panel-muted">
            © PeopleNet. Uso interno.
          </p>
        </div>

        <Image
          src="/illustrations/people-chain-white.png"
          alt=""
          width={2503}
          height={2794}
          sizes="220px"
          priority
          className="pointer-events-none absolute right-8 bottom-14 w-44 opacity-25 xl:w-52"
        />
        <AccentArc className="-bottom-28" />
      </aside>

      <div className="flex min-h-dvh flex-col">
        {/* Banda de marca móvil */}
        <div className="bg-brand-surface relative overflow-hidden px-5 pt-5 pb-14 text-panel-foreground sm:px-8 lg:hidden">
          <div className="relative z-10 flex items-center justify-between">
            <Link
              href="/"
              className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-highlight/70"
            >
              <BrandMark tone="inverse" priority />
            </Link>
            <ThemeToggle className="text-panel-foreground hover:bg-panel-foreground/10 hover:text-panel-foreground" />
          </div>
          <Claim className="relative z-10 mt-7 text-[1.9rem] leading-[1.08] font-semibold tracking-[-0.03em]" />
          <AccentArc className="-bottom-32" />
        </div>

        <header className="hidden justify-end px-8 pt-6 lg:flex">
          <ThemeToggle />
        </header>

        <main
          id="main"
          className="relative z-10 -mt-8 flex flex-1 justify-center px-4 pb-12 sm:px-8 lg:mt-0 lg:items-center lg:pb-16"
        >
          <div className="animate-rise h-fit w-full max-w-[27rem] rounded-2xl border bg-card p-6 shadow-raised sm:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
