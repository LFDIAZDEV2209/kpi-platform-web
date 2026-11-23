import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { formatNumber } from "@/features/admin/format";

type PaginationProps = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  /** Construye el href de una página conservando el resto de filtros. */
  hrefFor: (page: number) => string;
  /** Sustantivo plural para el resumen ("usuarios", "errores"). */
  noun: string;
};

/** Paginación server-side con enlaces reales (funciona sin JS y con el botón atrás). */
export function Pagination({
  page,
  pageSize,
  totalItems,
  totalPages,
  hrefFor,
  noun,
}: PaginationProps) {
  const from = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav
      aria-label={`Paginación de ${noun}`}
      className="mt-4 flex flex-col items-center justify-between gap-3 text-sm sm:flex-row"
    >
      <p className="text-muted-foreground tabular-nums" aria-live="polite">
        Mostrando {formatNumber(from)}–{formatNumber(to)} de{" "}
        {formatNumber(totalItems)} {noun}
      </p>
      {totalPages > 1 ? (
        <div className="flex items-center gap-2">
          {hasPrev ? (
            <Button asChild variant="outline" size="sm" className="h-9 px-3">
              <Link href={hrefFor(page - 1)} rel="prev" scroll={false}>
                <ChevronLeftIcon aria-hidden="true" />
                Anterior
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" className="h-9 px-3" disabled>
              <ChevronLeftIcon aria-hidden="true" />
              Anterior
            </Button>
          )}
          <span className="px-1 text-muted-foreground tabular-nums">
            Página {formatNumber(page)} de{" "}
            {formatNumber(Math.max(totalPages, 1))}
          </span>
          {hasNext ? (
            <Button asChild variant="outline" size="sm" className="h-9 px-3">
              <Link href={hrefFor(page + 1)} rel="next" scroll={false}>
                Siguiente
                <ChevronRightIcon aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" className="h-9 px-3" disabled>
              Siguiente
              <ChevronRightIcon aria-hidden="true" />
            </Button>
          )}
        </div>
      ) : null}
    </nav>
  );
}
