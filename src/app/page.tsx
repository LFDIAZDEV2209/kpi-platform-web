import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { BrandTrace } from "@/features/auth/components/brand-trace";
import { getSession } from "@/lib/auth/session";

const PILLARS = [
  {
    index: "01",
    title: "Define",
    body: "Indicadores con meta, responsable y periodo.",
  },
  {
    index: "02",
    title: "Mide",
    body: "Avance capturado y validado en un solo lugar.",
  },
  {
    index: "03",
    title: "Decide",
    body: "Evaluaciones y reportes con evidencia trazable.",
  },
] as const;

export default async function HomePage() {
  if (await getSession()) redirect("/dashboard");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <BrandMark />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost" className="hidden sm:inline-flex">
            <Link href="/register">Crear cuenta</Link>
          </Button>
          <Button asChild>
            <Link href="/login">Iniciar sesión</Link>
          </Button>
        </div>
      </header>

      <main id="main" className="flex flex-1 flex-col">
        <section className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:py-20">
          <div className="animate-rise flex flex-col gap-7">
            <p className="font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">
              Gestión de desempeño · PeopleNet
            </p>
            <h1 className="max-w-xl text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl">
              Indicadores claros para equipos que rinden cuentas.
            </h1>
            <p className="max-w-lg text-base text-muted-foreground text-pretty sm:text-lg">
              Centraliza objetivos, avance y evaluaciones en una plataforma
              única, con criterios compartidos por toda la organización.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-11 px-5">
                <Link href="/login">
                  Iniciar sesión
                  <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-11 px-5">
                <Link href="/register">Crear cuenta</Link>
              </Button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-panel p-8 text-panel-foreground sm:p-10">
            <div aria-hidden="true" className="bg-grid absolute inset-0" />
            <div className="relative flex flex-col gap-10">
              <BrandTrace />
              <ol className="grid gap-5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                {PILLARS.map((pillar) => (
                  <li key={pillar.index} className="flex flex-col gap-1.5">
                    <span className="font-mono text-xs text-panel-signal tabular-nums">
                      {pillar.index}
                    </span>
                    <span className="text-sm font-medium">{pillar.title}</span>
                    <span className="text-sm text-panel-muted">
                      {pillar.body}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-5 py-6 text-xs text-muted-foreground sm:px-8">
        © PeopleNet. Uso interno.
      </footer>
    </div>
  );
}
