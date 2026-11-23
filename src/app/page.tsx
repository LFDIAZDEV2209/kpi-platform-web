import {
  ArrowRightIcon,
  ChartLineIcon,
  ClipboardCheckIcon,
  TargetIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";

const PILLARS = [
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

export default async function HomePage() {
  if (await getSession()) redirect("/dashboard");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <BrandMark priority />
        <div className="flex items-center gap-2">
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
        <section className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14 lg:py-16">
          <div className="animate-rise flex flex-col gap-7">
            <span className="w-fit rounded-full bg-highlight px-3 py-1 text-xs font-semibold text-highlight-foreground">
              Gestión del desempeño · PeopleNet
            </span>
            <h1 className="max-w-xl text-[2.6rem] leading-[1.04] font-semibold tracking-[-0.04em] sm:text-6xl">
              Tus metas. <span className="text-primary">Todo más claro.</span>
            </h1>
            <p className="max-w-lg text-lg text-muted-foreground text-pretty">
              Objetivos, avance y evaluaciones de tu organización en una sola
              plataforma.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className="h-12 rounded-xl px-6 text-base"
              >
                <Link href="/login">
                  Iniciar sesión
                  <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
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
          </div>

          <div className="bg-brand-surface relative overflow-hidden rounded-3xl p-7 text-panel-foreground shadow-raised sm:p-9">
            <Image
              src="/illustrations/people-chain-white.png"
              alt=""
              width={2503}
              height={2794}
              sizes="200px"
              priority
              className="pointer-events-none absolute -right-8 -bottom-10 w-36 opacity-10 sm:w-44"
            />
            <ul className="relative flex flex-col gap-6">
              {PILLARS.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex items-start gap-4">
                  <span
                    aria-hidden="true"
                    className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-panel-foreground/12 ring-1 ring-panel-foreground/15"
                  >
                    <Icon className="size-5" strokeWidth={1.75} />
                  </span>
                  <span className="flex flex-col gap-1 pt-0.5">
                    <span className="text-lg font-semibold tracking-tight">
                      {title}
                    </span>
                    <span className="text-sm text-panel-muted">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div
              aria-hidden="true"
              className="relative mt-8 h-1 w-16 rounded-full bg-highlight"
            />
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-7xl px-5 py-6 text-xs text-muted-foreground sm:px-8">
        © PeopleNet. Uso interno.
      </footer>
    </div>
  );
}
