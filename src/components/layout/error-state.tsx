"use client";

import { RotateCcwIcon, TriangleAlertIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";

type ErrorStateProps = {
  error: unknown;
  retry: () => void;
  homeHref?: string;
  homeLabel?: string;
};

/** Fallback de `error.tsx`: mensaje accionable, reintento y salida segura. Nunca muestra trazas. */
export function ErrorState({
  error,
  retry,
  homeHref = "/",
  homeLabel = "Ir al inicio",
}: ErrorStateProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const digest =
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : null;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-5 py-16 text-center"
    >
      <div className="flex size-11 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <TriangleAlertIcon aria-hidden="true" className="size-5" />
      </div>
      <div className="flex flex-col gap-2">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-semibold tracking-tight outline-none"
        >
          Algo salió mal
        </h1>
        <p className="text-sm text-muted-foreground">
          No pudimos cargar esta sección. Intenta de nuevo; si el problema
          continúa, contacta a soporte.
        </p>
        {digest ? (
          <p className="font-mono text-xs text-muted-foreground">
            Referencia: {digest}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" onClick={retry}>
          <RotateCcwIcon aria-hidden="true" />
          Reintentar
        </Button>
        <Button asChild variant="outline">
          <Link href={homeHref}>{homeLabel}</Link>
        </Button>
      </div>
    </div>
  );
}
