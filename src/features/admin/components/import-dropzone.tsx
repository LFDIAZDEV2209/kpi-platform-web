"use client";

import {
  CloudUploadIcon,
  FileSpreadsheetIcon,
  Loader2Icon,
  XIcon,
} from "lucide-react";
import { useId, useRef, useState, type DragEvent } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { formatNumber } from "@/features/admin/format";
import { importFileSchema } from "@/features/admin/schemas";
import { cn } from "@/lib/utils";

type ImportDropzoneProps = {
  onSubmit: (file: File) => void;
  submitting: boolean;
  /** Error del servidor tras el envío (mensaje ya traducido). */
  serverError?: string | null;
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${formatNumber(bytes)} B`;
  if (bytes < 1024 * 1024)
    return `${formatNumber(Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString("es-MX", { maximumFractionDigits: 1 })} MB`;
}

/**
 * Selector de CSV con arrastrar y soltar. El control real es un `<input type="file">` nativo
 * asociado a su label: funciona con teclado y lector de pantalla sin ARIA adicional.
 */
export function ImportDropzone({
  onSubmit,
  submitting,
  serverError,
}: ImportDropzoneProps) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  function choose(candidate: File | undefined) {
    if (!candidate) return;
    const parsed = importFileSchema.safeParse(candidate);
    setFile(parsed.success ? parsed.data : null);
    setError(
      parsed.success
        ? null
        : (parsed.error.issues[0]?.message ?? "Archivo inválido"),
    );
  }

  function clear() {
    setFile(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files[0]);
  }

  const shownError = error ?? serverError ?? null;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!file) {
          setError("Selecciona un archivo CSV");
          inputRef.current?.focus();
          return;
        }
        onSubmit(file);
      }}
      className="flex flex-col gap-4"
    >
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "group relative flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
          "has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
          dragging
            ? "border-brand bg-accent"
            : "hover:border-foreground/30 hover:bg-muted/40",
          shownError && "border-destructive/60",
        )}
      >
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground group-hover:text-foreground"
        >
          <CloudUploadIcon className="size-6" strokeWidth={1.75} />
        </span>
        <span className="text-sm font-medium">
          Arrastra tu archivo aquí o{" "}
          <span className="text-brand underline underline-offset-4">
            elige uno
          </span>
        </span>
        <span id={hintId} className="text-xs text-muted-foreground">
          Formato CSV (UTF-8), máximo 5 MB.
        </span>
        <input
          ref={inputRef}
          id={inputId}
          name="file"
          aria-label="Archivo CSV de usuarios"
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          aria-describedby={shownError ? `${hintId} ${errorId}` : hintId}
          aria-invalid={Boolean(shownError)}
          onChange={(event) => choose(event.target.files?.[0])}
        />
      </label>

      {file ? (
        <div className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5">
          <FileSpreadsheetIcon
            aria-hidden="true"
            className="size-5 shrink-0 text-brand"
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{file.name}</span>
            <span className="text-xs text-muted-foreground">
              {formatSize(file.size)}
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={clear}
            aria-label={`Quitar ${file.name}`}
            disabled={submitting}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      ) : null}

      {shownError ? <FieldError id={errorId}>{shownError}</FieldError> : null}

      <div>
        <Button
          type="submit"
          size="lg"
          className="h-10 w-full sm:w-auto"
          disabled={submitting}
        >
          {submitting ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : null}
          {submitting ? "Subiendo…" : "Importar usuarios"}
        </Button>
      </div>
    </form>
  );
}
