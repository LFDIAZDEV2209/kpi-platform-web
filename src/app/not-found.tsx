import type { Metadata } from "next";
import Link from "next/link";

import { BrandMark } from "@/components/layout/brand-mark";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <main
      id="main"
      className="flex min-h-dvh flex-col items-center justify-center gap-8 px-5 text-center"
    >
      <BrandMark compact />
      <div className="flex max-w-md flex-col gap-3">
        <p className="font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">
          Error 404
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          No encontramos esta página
        </h1>
        <p className="text-sm text-muted-foreground">
          Es posible que el enlace esté incompleto o que la página se haya
          movido.
        </p>
      </div>
      <Button asChild>
        <Link href="/">Volver al inicio</Link>
      </Button>
    </main>
  );
}
