import {
  ArrowRightIcon,
  ChartLineIcon,
  ClipboardCheckIcon,
  MailCheckIcon,
  TargetIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";

/** Ciclo de desempeño: es una secuencia real (definir → medir → decidir). */
const CYCLE = [
  {
    icon: TargetIcon,
    title: "Define",
    body: "Indicadores con meta, responsable y periodo.",
  },
  {
    icon: ChartLineIcon,
    title: "Mide",
    body: "Avance capturado y validado en un solo lugar.",
  },
  {
    icon: ClipboardCheckIcon,
    title: "Decide",
    body: "Evaluaciones y reportes con evidencia trazable.",
  },
] as const;

/**
 * Portada pública (PN-15): acción primaria "Iniciar sesión", solicitud de acceso secundaria y
 * fotografía de equipo con el ciclo de desempeño PeopleNet. Un solo momento de entrada: el texto
 * sube y la fotografía se descubre; con movimiento reducido todo aparece en su estado final.
 */
export default async function HomePage() {
  if (await getSession()) redirect("/dashboard");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-5">
        <Link
          href="/"
          className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <BrandMark priority />
        </Link>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost" className="hidden sm:inline-flex">
            <Link href="/request-access">Solicitar acceso</Link>
          </Button>
          <Button asChild>
            <Link href="/login">Iniciar sesión</Link>
          </Button>
        </div>
      </header>

      <main id="main" className="flex flex-1 flex-col">
        <section
          aria-labelledby="home-title"
          className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-4 pt-6 pb-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:py-12"
        >
          <div className="animate-rise flex flex-col gap-6 lg:gap-7">
            <h1
              id="home-title"
              className="max-w-xl text-[2.6rem] leading-[1.02] font-semibold tracking-[-0.035em] sm:text-6xl xl:text-[4.25rem]"
            >
              Tus metas.
              <span className="block text-primary">Todo más claro.</span>
            </h1>
            <p className="max-w-[34rem] text-lg leading-relaxed text-muted-foreground text-pretty">
              La plataforma de desempeño de PeopleNet: objetivos, avance y
              evaluaciones de tu organización con criterios compartidos.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button
                asChild
                size="lg"
                className="group/cta h-12 rounded-xl px-6 text-base shadow-raised"
              >
                <Link href="/login">
                  Iniciar sesión
                  <ArrowRightIcon
                    aria-hidden="true"
                    data-icon="inline-end"
                    className="transition-transform duration-200 ease-out group-hover/cta:translate-x-0.5"
                  />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-xl px-6 text-base"
              >
                <Link href="/request-access">Solicitar acceso</Link>
              </Button>
            </div>
            <p className="flex max-w-md items-start gap-2.5 text-sm text-muted-foreground">
              <MailCheckIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-brand"
              />
              <span>
                ¿Aún sin cuenta? RRHH revisa tu solicitud y te envía una
                invitación por correo.
              </span>
            </p>
          </div>

          <figure className="animate-unveil relative isolate overflow-hidden rounded-3xl bg-panel text-panel-foreground shadow-raised">
            <div className="relative aspect-[3/4] sm:aspect-[5/4] lg:aspect-[8/9]">
              <Image
                src="/images/people/team.jpg"
                alt="Equipo de trabajo revisando avances en una reunión"
                fill
                priority
                sizes="(min-width: 1280px) 600px, (min-width: 1024px) 46vw, 100vw"
                className="object-cover object-[60%_35%]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-transparent from-10% via-panel-deep/85 via-45% to-panel-deep sm:from-30% sm:via-panel-deep/75 sm:via-60%"
              />
            </div>
            <figcaption className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
              <p className="mb-4 text-sm font-semibold text-panel-foreground">
                Ciclo de desempeño
              </p>
              <ol className="grid gap-3 sm:grid-cols-3 sm:gap-4">
                {CYCLE.map(({ icon: Icon, title, body }) => (
                  <li
                    key={title}
                    className="flex items-start gap-3 sm:flex-col sm:gap-2.5"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-panel-foreground/14 ring-1 ring-panel-foreground/20"
                    >
                      <Icon className="size-[1.1rem]" strokeWidth={1.75} />
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="font-semibold">{title}</span>
                      <span className="text-sm leading-snug text-panel-foreground/85">
                        {body}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
              <span
                aria-hidden="true"
                className="mt-5 block h-1 w-12 rounded-full bg-highlight"
              />
            </figcaption>
          </figure>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-7xl px-4 py-6 text-xs text-muted-foreground sm:px-8">
        © PeopleNet. Uso interno.
      </footer>
    </div>
  );
}
