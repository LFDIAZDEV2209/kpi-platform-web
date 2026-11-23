"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  RotateCcwIcon,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getImportErrors, importJobPath } from "@/features/admin/api";
import { formatNumber } from "@/features/admin/format";
import { adminMessageForCode } from "@/features/admin/messages";
import { BffRequestError, unwrap } from "@/lib/bff/browser";

const PAGE_SIZE = 10;

/** Filas rechazadas del job, paginadas en cliente contra el BFF, con descarga CSV completa. */
export function ImportErrorsTable({
  jobId,
  failed,
}: {
  jobId: string;
  failed: number;
}) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["admin", "import-errors", jobId, page],
    queryFn: async ({ signal }) =>
      unwrap(
        await getImportErrors(jobId, page, { signal, pageSize: PAGE_SIZE }),
      ),
    placeholderData: keepPreviousData,
  });

  const data = query.data;
  const totalPages = Math.max(data?.totalPages ?? 1, 1);

  return (
    <section
      aria-labelledby="import-errors-title"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="import-errors-title" className="text-base font-semibold">
            Filas con error
          </h2>
          <p className="text-sm text-muted-foreground">
            {formatNumber(failed)}{" "}
            {failed === 1 ? "fila no se importó" : "filas no se importaron"}.
            Corrige el archivo y vuelve a importarlo; las filas correctas no se
            duplican.
          </p>
        </div>
        <Button asChild variant="outline">
          <a href={`${importJobPath(jobId)}/errors.csv`} download>
            <DownloadIcon aria-hidden="true" />
            Descargar errores CSV
          </a>
        </Button>
      </div>

      {query.isError ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"
        >
          <p>
            No pudimos cargar los errores.{" "}
            {query.error instanceof BffRequestError
              ? adminMessageForCode(query.error.code)
              : null}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => query.refetch()}
          >
            <RotateCcwIcon aria-hidden="true" />
            Reintentar
          </Button>
        </div>
      ) : !data ? (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-xl border p-4"
        >
          <span className="sr-only">Cargando errores…</span>
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-6 w-full" aria-hidden="true" />
          ))}
        </div>
      ) : (
        <>
          <div
            className="overflow-hidden rounded-2xl border bg-card shadow-soft"
            aria-busy={query.isFetching}
          >
            <Table containerClassName="max-h-[min(60vh,32rem)] overflow-y-auto">
              <TableCaption className="sr-only">
                Filas con error, página {data.page} de {totalPages}
              </TableCaption>
              <TableHeader className="sticky top-0 z-10 bg-card shadow-[0_1px_0_var(--border)] [&_tr]:bg-muted/50">
                <TableRow>
                  <TableHead scope="col" className="w-20 pl-4">
                    Fila
                  </TableHead>
                  <TableHead scope="col" className="hidden sm:table-cell">
                    Correo
                  </TableHead>
                  <TableHead scope="col" className="pr-4">
                    <span className="sm:hidden">Correo · </span>Error
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item) => (
                  <TableRow key={`${item.rowNumber}-${item.error}`}>
                    <TableCell className="pl-4 align-top font-mono tabular-nums">
                      {item.rowNumber}
                    </TableCell>
                    <TableCell className="hidden max-w-56 truncate align-top sm:table-cell">
                      {item.email || "—"}
                    </TableCell>
                    <TableCell className="pr-4 align-top whitespace-normal">
                      <span className="sm:hidden">
                        {item.email ? (
                          <span className="block text-xs text-muted-foreground">
                            {item.email}
                          </span>
                        ) : null}
                      </span>
                      {item.error}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 ? (
            <nav
              aria-label="Paginación de errores"
              className="flex items-center justify-end gap-2 text-sm"
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 px-3"
                onClick={() => setPage((current) => current - 1)}
                disabled={page <= 1 || query.isFetching}
              >
                <ChevronLeftIcon aria-hidden="true" />
                Anterior
              </Button>
              <span
                className="px-1 text-muted-foreground tabular-nums"
                aria-live="polite"
              >
                Página {formatNumber(page)} de {formatNumber(totalPages)}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 px-3"
                onClick={() => setPage((current) => current + 1)}
                disabled={page >= totalPages || query.isFetching}
              >
                Siguiente
                <ChevronRightIcon aria-hidden="true" />
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </section>
  );
}
