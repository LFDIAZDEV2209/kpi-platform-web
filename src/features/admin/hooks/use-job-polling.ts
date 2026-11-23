"use client";

import { useQuery } from "@tanstack/react-query";

import { getBulkBatch, getImportJob } from "@/features/admin/api";
import { BffRequestError, unwrap } from "@/lib/bff/browser";
import type { BulkBatch, ImportJob, ImportJobStatus } from "@/types/admin";

/** Intervalo de polling de jobs/batches (2 s, según la tarea 0002). */
export const POLL_INTERVAL_MS = 2_000;

const TERMINAL_IMPORT: ReadonlySet<ImportJobStatus> = new Set([
  "completed",
  "completed_with_errors",
  "failed",
]);
const TERMINAL_BULK: ReadonlySet<string> = new Set([
  "completed",
  "completed_with_errors",
  "failed",
  "cancelled",
]);

export function isImportFinished(
  job: Pick<ImportJob, "status"> | undefined,
): boolean {
  return Boolean(job && TERMINAL_IMPORT.has(job.status));
}

export function isBulkFinished(
  batch: Pick<BulkBatch, "status"> | undefined,
): boolean {
  return Boolean(batch && TERMINAL_BULK.has(batch.status));
}

/**
 * Intervalo de polling: se detiene en estado terminal y también en error (tras agotar
 * reintentos); la UI ofrece "Reintentar" en lugar de martillear al API.
 */
function pollWhile(hasError: boolean, finished: boolean): number | false {
  return hasError || finished ? false : POLL_INTERVAL_MS;
}

/** Errores de sesión/permiso no se reintentan: no van a resolverse solos. */
function shouldRetry(failureCount: number, error: Error): boolean {
  if (
    error instanceof BffRequestError &&
    [401, 403, 404].includes(error.status)
  )
    return false;
  return failureCount < 3;
}

/** Estado de un job de importación; sondea cada 2 s hasta un estado terminal. */
export function useImportJob(jobId: string | null) {
  return useQuery({
    queryKey: ["admin", "import-job", jobId],
    queryFn: async ({ signal }) =>
      unwrap(await getImportJob(jobId ?? "", { signal })),
    enabled: Boolean(jobId),
    refetchInterval: (query) =>
      pollWhile(
        query.state.status === "error",
        isImportFinished(query.state.data),
      ),
    refetchIntervalInBackground: false,
    retry: shouldRetry,
  });
}

/** Estado de un batch de correos; sondea cada 2 s hasta un estado terminal. */
export function useBulkBatch(batchId: string | null) {
  return useQuery({
    queryKey: ["admin", "bulk-batch", batchId],
    queryFn: async ({ signal }) =>
      unwrap(await getBulkBatch(batchId ?? "", { signal })),
    enabled: Boolean(batchId),
    refetchInterval: (query) =>
      pollWhile(
        query.state.status === "error",
        isBulkFinished(query.state.data),
      ),
    refetchIntervalInBackground: false,
    retry: shouldRetry,
  });
}
