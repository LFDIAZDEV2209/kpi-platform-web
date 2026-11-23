"use client";

import { DownloadIcon, RotateCcwIcon, UploadIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { uploadImport } from "@/features/admin/api";
import { ImportDropzone } from "@/features/admin/components/import-dropzone";
import { ImportErrorsTable } from "@/features/admin/components/import-errors-table";
import {
  JobProgressCard,
  type StatusDescriptor,
} from "@/features/admin/components/job-status";
import { formatDateTime } from "@/features/admin/format";
import { useImportJob } from "@/features/admin/hooks/use-job-polling";
import { adminMessageForCode } from "@/features/admin/messages";
import { IMPORT_COLUMNS } from "@/features/admin/schemas";
import { BffRequestError } from "@/lib/bff/browser";
import type { ImportJob, ImportJobStatus } from "@/types/admin";

export const IMPORT_STATUS: Record<ImportJobStatus, StatusDescriptor> = {
  queued: { label: "En cola", tone: "pending" },
  processing: { label: "Procesando", tone: "running" },
  completed: { label: "Completado", tone: "success" },
  completed_with_errors: { label: "Completado con errores", tone: "warning" },
  failed: { label: "Falló", tone: "error" },
};

export function importPercent(
  job: Pick<ImportJob, "status" | "total" | "processed">,
): number | null {
  if (job.status === "completed" || job.status === "completed_with_errors")
    return 100;
  if (job.total === 0) return job.status === "queued" ? null : 0;
  return Math.min(100, (job.processed / job.total) * 100);
}

const COLUMN_HELP: Record<(typeof IMPORT_COLUMNS)[number], string> = {
  email: "Correo único de la persona. Obligatorio.",
  first_name: "Nombre. Obligatorio.",
  last_name: "Apellido. Obligatorio.",
  role: "Un rol por fila: Employee, Manager o Administrator. Si se omite, se asigna Employee.",
};

/**
 * Flujo de importación: subir CSV → job en el API → polling cada 2 s → resultado y errores.
 * El `jobId` vive en la URL (`?job=`) para sobrevivir recargas y poder compartir el enlace.
 */
export function ImportWorkspace({ jobId }: { jobId: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const job = useImportJob(jobId);

  async function handleUpload(file: File) {
    setUploading(true);
    setUploadError(null);
    const result = await uploadImport(file);
    setUploading(false);
    if (!result.ok) {
      setUploadError(
        result.error.errors?.file?.[0] ??
          adminMessageForCode(result.error.code),
      );
      return;
    }
    toast.success("Archivo recibido", {
      description: "Procesaremos las filas en segundo plano.",
    });
    router.replace(`${pathname}?job=${encodeURIComponent(result.data.jobId)}`, {
      scroll: false,
    });
  }

  function startOver() {
    router.replace(pathname, { scroll: false });
  }

  if (!jobId) {
    return (
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section
          aria-labelledby="upload-title"
          className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6"
        >
          <h2 id="upload-title" className="mb-4 text-base font-semibold">
            Subir archivo
          </h2>
          <ImportDropzone
            onSubmit={handleUpload}
            submitting={uploading}
            serverError={uploadError}
          />
        </section>

        <section
          aria-labelledby="format-title"
          className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6"
        >
          <h2 id="format-title" className="text-base font-semibold">
            Formato esperado
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Primera fila con encabezados, separador coma, codificación UTF-8.
          </p>
          <dl className="mt-4 flex flex-col divide-y">
            {IMPORT_COLUMNS.map((column) => (
              <div
                key={column}
                className="grid gap-1 py-2.5 sm:grid-cols-[7rem_1fr] sm:gap-3"
              >
                <dt>
                  <code className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-xs">
                    {column}
                  </code>
                </dt>
                <dd className="text-sm text-muted-foreground">
                  {COLUMN_HELP[column]}
                </dd>
              </div>
            ))}
          </dl>
          <Button asChild variant="outline" className="mt-4">
            <a href="/templates/plantilla-usuarios.csv" download>
              <DownloadIcon aria-hidden="true" />
              Descargar plantilla
            </a>
          </Button>
        </section>
      </div>
    );
  }

  if (job.isError) {
    const message =
      job.error instanceof BffRequestError
        ? adminMessageForCode(job.error.code)
        : "No pudimos consultar el estado de la importación.";
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-5"
      >
        <div>
          <h2 className="text-base font-semibold">
            No pudimos consultar la importación
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{message}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => job.refetch()}>
            <RotateCcwIcon aria-hidden="true" />
            Reintentar
          </Button>
          <Button type="button" variant="outline" onClick={startOver}>
            Importar otro archivo
          </Button>
        </div>
      </div>
    );
  }

  if (!job.data) {
    return (
      <JobProgressCard
        title="Importación de usuarios"
        status={{ label: "Consultando…", tone: "pending" }}
        percent={null}
        counters={[
          { label: "Total", value: 0 },
          { label: "Procesadas", value: 0 },
          { label: "Correctas", value: 0 },
          { label: "Con error", value: 0, tone: "error" },
        ]}
      />
    );
  }

  const data = job.data;
  const finished =
    data.status === "completed" ||
    data.status === "completed_with_errors" ||
    data.status === "failed";

  return (
    <div className="flex flex-col gap-6">
      <JobProgressCard
        title="Importación de usuarios"
        status={IMPORT_STATUS[data.status]}
        percent={importPercent(data)}
        meta={
          <>
            Creada {formatDateTime(data.createdAt)}
            {data.finishedAt
              ? ` · Finalizada ${formatDateTime(data.finishedAt)}`
              : null}
          </>
        }
        counters={[
          { label: "Total", value: data.total },
          { label: "Procesadas", value: data.processed },
          { label: "Correctas", value: data.succeeded, tone: "success" },
          { label: "Con error", value: data.failed, tone: "error" },
        ]}
        actions={
          finished ? (
            <Button
              type="button"
              variant={data.status === "failed" ? "default" : "outline"}
              onClick={startOver}
            >
              <UploadIcon aria-hidden="true" />
              {data.status === "failed"
                ? "Reintentar con otro archivo"
                : "Importar otro archivo"}
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">
              Puedes salir de esta página: la importación continúa en segundo
              plano.
            </p>
          )
        }
      />
      {data.status === "failed" ? (
        <p className="text-sm text-muted-foreground">
          El archivo no pudo procesarse. Verifica que tenga los encabezados
          esperados y que esté en UTF-8.
        </p>
      ) : null}
      {data.failed > 0 && finished ? (
        <ImportErrorsTable jobId={data.id} failed={data.failed} />
      ) : null}
    </div>
  );
}
