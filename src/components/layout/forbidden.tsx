import { ArrowLeftIcon, ShieldXIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

type ForbiddenProps = {
  /** Permiso que falta, para que la persona sepa qué pedir. */
  permission?: string;
};

/** Estado 403: explica qué falta y ofrece salida. El encabezado es el h1 de la página. */
export function Forbidden({ permission }: ForbiddenProps) {
  return (
    <section
      aria-labelledby="forbidden-title"
      className="mx-auto flex max-w-lg flex-col items-center gap-6 py-16 text-center"
    >
      <span
        aria-hidden="true"
        className="flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive"
      >
        <ShieldXIcon className="size-6" strokeWidth={1.75} />
      </span>
      <div className="flex flex-col gap-2">
        <p className="font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">
          Error 403 · Acceso restringido
        </p>
        <h1
          id="forbidden-title"
          className="text-2xl font-semibold tracking-tight text-balance"
        >
          No tienes acceso a esta sección
        </h1>
        <p className="text-sm text-muted-foreground text-pretty">
          Tu cuenta no tiene los permisos necesarios. Si crees que es un error,
          pide acceso a un administrador de la plataforma.
        </p>
        {permission ? (
          <p className="text-sm text-muted-foreground">
            Permiso requerido:{" "}
            <code className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
              {permission}
            </code>
          </p>
        ) : null}
      </div>
      <Button asChild variant="outline">
        <Link href="/dashboard">
          <ArrowLeftIcon aria-hidden="true" />
          Volver al dashboard
        </Link>
      </Button>
    </section>
  );
}
