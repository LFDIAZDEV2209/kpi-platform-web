import { ChartLineIcon, ClipboardCheckIcon, TargetIcon } from "lucide-react";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { PATHNAME_HEADER } from "@/lib/auth/session";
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

/** Fotografía por ruta: `/request-access` usa una escena distinta a la del login. */
type Hero = { src: string; position: string; extraShade?: boolean };

const HERO_BY_PATH: Record<string, Hero> = {
  // Foto más luminosa: capa adicional para mantener el texto claro ≥ 4.5:1.
  "/request-access": {
    src: "/images/people/reflection.jpg",
    position: "object-[62%_center]",
    extraShade: true,
  },
};
const DEFAULT_HERO: Hero = {
  src: "/images/people/login-hero.webp",
  position: "object-[78%_center]",
};

function Claim({ className }: { className?: string }) {
  return (
    <p className={className}>
      Tus metas.
      <br />
      Todo <span className="text-highlight">más claro.</span>
    </p>
  );
}

/**
 * Layout de autenticación PeopleNet.
 * Desktop: fotografía con overlay azul degradado (claim y propuestas de valor) y formulario en
 * card blanca. Móvil: foto recortada con overlay vertical, marca y claim; la card sube encima.
 */
export default async function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname =
    (await headers()).get(PATHNAME_HEADER)?.split("?")[0] ?? "/login";
  const hero = HERO_BY_PATH[pathname] ?? DEFAULT_HERO;

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <aside
        aria-label="Acerca de la plataforma"
        className="relative hidden overflow-hidden bg-panel text-panel-foreground lg:flex lg:flex-col"
      >
        <Image
          src={hero.src}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 60vw, 0px"
          className={cn("object-cover", hero.position)}
        />
        <div aria-hidden="true" className="bg-hero-overlay absolute inset-0" />
        {hero.extraShade ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-panel-deep/60 via-panel-deep/35 to-transparent"
          />
        ) : null}

        <div className="relative z-10 flex flex-1 flex-col gap-10 p-10 xl:p-14">
          <Link
            href="/"
            className="w-fit rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-highlight/70"
          >
            <BrandMark tone="inverse" size="lg" priority />
          </Link>

          <div className="flex max-w-md flex-col gap-9 pt-4 xl:pt-10">
            <div className="flex flex-col gap-5">
              <span className="w-fit rounded-full bg-highlight px-3 py-1 text-xs font-semibold text-highlight-foreground">
                ERP de talento · Gestión del desempeño
              </span>
              <Claim className="text-[2.75rem] leading-[1.04] font-semibold tracking-[-0.04em] text-balance xl:text-[3.4rem]" />
              <p className="max-w-sm text-base text-panel-foreground/85">
                Indicadores, avance y evaluaciones de tu organización, con
                criterios compartidos.
              </p>
            </div>

            <ul className="flex flex-col gap-4">
              {VALUE_PROPS.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex items-start gap-4">
                  <span
                    aria-hidden="true"
                    className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-panel-foreground/14 ring-1 ring-panel-foreground/20 backdrop-blur-sm"
                  >
                    <Icon className="size-5" strokeWidth={1.75} />
                  </span>
                  <span className="flex flex-col gap-0.5 pt-0.5">
                    <span className="text-[0.95rem] font-semibold">
                      {title}
                    </span>
                    <span className="text-sm text-panel-foreground/80">
                      {body}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-auto flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-1 w-10 rounded-full bg-highlight"
            />
            <p className="text-xs text-panel-foreground/80">
              © PeopleNet. Uso interno.
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        {/* Banda móvil con fotografía */}
        <div className="relative overflow-hidden bg-panel px-5 pt-5 pb-16 text-panel-foreground sm:px-8 lg:hidden">
          <Image
            src={hero.src}
            alt=""
            fill
            priority
            sizes="(max-width: 1023px) 100vw, 0px"
            className={cn("object-cover", hero.position)}
          />
          <div
            aria-hidden="true"
            className="bg-hero-overlay-vertical absolute inset-0"
          />
          <div className="relative z-10 flex items-center justify-between">
            <Link
              href="/"
              className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-highlight/70"
            >
              <BrandMark tone="inverse" priority />
            </Link>
            <ThemeToggle className="text-panel-foreground hover:bg-panel-foreground/10 hover:text-panel-foreground" />
          </div>
          <Claim className="relative z-10 mt-16 text-[2rem] leading-[1.06] font-semibold tracking-[-0.035em] sm:mt-24" />
        </div>

        <header className="hidden justify-end px-8 pt-6 lg:flex">
          <ThemeToggle />
        </header>

        <main
          id="main"
          className="relative z-10 -mt-9 flex flex-1 justify-center px-4 pb-12 sm:px-8 lg:mt-0 lg:items-center lg:pb-16"
        >
          <div className="animate-rise h-fit w-full max-w-[28rem] rounded-2xl border bg-card p-6 shadow-raised sm:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
