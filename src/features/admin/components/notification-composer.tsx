"use client";

import {
  Loader2Icon,
  MailPlusIcon,
  RotateCcwIcon,
  SendIcon,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { sendBulkNotification } from "@/features/admin/api";
import {
  JobProgressCard,
  type StatusDescriptor,
} from "@/features/admin/components/job-status";
import {
  RecipientPicker,
  type Recipient,
} from "@/features/admin/components/recipient-picker";
import { formatDateTime, formatNumber } from "@/features/admin/format";
import {
  isBulkFinished,
  useBulkBatch,
} from "@/features/admin/hooks/use-job-polling";
import { adminMessageForCode } from "@/features/admin/messages";
import {
  MAX_MESSAGE_LENGTH,
  MAX_SUBJECT_LENGTH,
  bulkNotificationSchema,
  type BulkNotificationRequest,
} from "@/features/admin/schemas";
import { FormAlert } from "@/features/auth/components/form-alert";
import { BffRequestError } from "@/lib/bff/browser";
import { APP_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { BulkBatch, Role } from "@/types/admin";

type Mode = "role" | "users";
type FieldErrors = Partial<
  Record<"subject" | "message" | "recipients", string>
>;

const BULK_STATUS: Record<string, StatusDescriptor> = {
  queued: { label: "En cola", tone: "pending" },
  sending: { label: "Enviando", tone: "running" },
  processing: { label: "Enviando", tone: "running" },
  completed: { label: "Enviado", tone: "success" },
  completed_with_errors: { label: "Enviado con errores", tone: "warning" },
  failed: { label: "Falló", tone: "error" },
  cancelled: { label: "Cancelado", tone: "error" },
};

export function bulkStatus(status: string): StatusDescriptor {
  return BULK_STATUS[status] ?? { label: "En curso", tone: "running" };
}

export function bulkPercent(
  batch: Pick<BulkBatch, "total" | "sent" | "failed" | "status">,
): number | null {
  if (batch.total === 0) return batch.status === "queued" ? null : 0;
  return Math.min(100, ((batch.sent + batch.failed) / batch.total) * 100);
}

function CharCounter({
  id,
  value,
  max,
}: {
  id: string;
  value: string;
  max: number;
}) {
  const near = value.length > max * 0.9;
  return (
    <span
      id={id}
      className={cn(
        "text-xs tabular-nums",
        near ? "text-destructive" : "text-muted-foreground",
      )}
    >
      {formatNumber(value.length)} / {formatNumber(max)}
      <span className="sr-only"> caracteres</span>
    </span>
  );
}

/**
 * Compositor de correos masivos en texto plano: destinatarios (rol o selección), asunto,
 * mensaje, vista previa y confirmación. Tras enviar, el `batchId` pasa a la URL (`?batch=`)
 * y se sigue el progreso con polling.
 */
export function NotificationComposer({
  roles,
  batchId,
}: {
  roles: readonly Role[];
  batchId: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [mode, setMode] = useState<Mode>("role");
  const [role, setRole] = useState("");
  const [recipients, setRecipients] = useState<Map<string, Recipient>>(
    new Map(),
  );
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingRequest, setPendingRequest] =
    useState<BulkNotificationRequest | null>(null);
  const [sending, setSending] = useState(false);
  const batch = useBulkBatch(batchId);

  function review() {
    setFormError(null);
    const parsed = bulkNotificationSchema.safeParse({
      subject,
      message,
      recipients:
        mode === "role"
          ? { role: role || undefined }
          : { userIds: Array.from(recipients.keys()) },
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (
          (key === "subject" || key === "message" || key === "recipients") &&
          !next[key]
        ) {
          next[key] =
            key === "recipients" && mode === "role"
              ? "Elige el rol que recibirá el correo"
              : issue.message;
        }
      }
      setErrors(next);
      const first = (["recipients", "subject", "message"] as const).find(
        (key) => next[key],
      );
      if (first) document.getElementById(`bulk-${first}`)?.focus();
      return;
    }
    setErrors({});
    setPendingRequest(parsed.data);
  }

  async function confirmSend() {
    if (!pendingRequest) return;
    setSending(true);
    const result = await sendBulkNotification(pendingRequest);
    setSending(false);
    setPendingRequest(null);
    if (!result.ok) {
      setFormError(adminMessageForCode(result.error.code));
      return;
    }
    toast.success("Envío en cola", {
      description: `${formatNumber(result.data.queued)} correos programados.`,
    });
    router.replace(
      `${pathname}?batch=${encodeURIComponent(result.data.batchId)}`,
      { scroll: false },
    );
  }

  function startOver() {
    setSubject("");
    setMessage("");
    setRecipients(new Map());
    setRole("");
    router.replace(pathname, { scroll: false });
  }

  if (batchId) {
    if (batch.isError) {
      return (
        <div
          role="alert"
          className="flex flex-col items-start gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-5"
        >
          <div>
            <h2 className="text-base font-semibold">
              No pudimos consultar el envío
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {batch.error instanceof BffRequestError
                ? adminMessageForCode(batch.error.code)
                : "Inténtalo de nuevo en unos segundos."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => batch.refetch()}>
              <RotateCcwIcon aria-hidden="true" />
              Reintentar
            </Button>
            <Button type="button" variant="outline" onClick={startOver}>
              Redactar otro correo
            </Button>
          </div>
        </div>
      );
    }
    const data = batch.data;
    return (
      <JobProgressCard
        title={data ? `“${data.subject}”` : "Correo masivo"}
        status={
          data
            ? bulkStatus(data.status)
            : { label: "Consultando…", tone: "pending" }
        }
        percent={data ? bulkPercent(data) : null}
        meta={
          data ? (
            <>
              Creado {formatDateTime(data.createdAt)}
              {data.finishedAt
                ? ` · Finalizado ${formatDateTime(data.finishedAt)}`
                : null}
            </>
          ) : null
        }
        counters={[
          { label: "Destinatarios", value: data?.total ?? 0 },
          { label: "Enviados", value: data?.sent ?? 0, tone: "success" },
          { label: "Fallidos", value: data?.failed ?? 0, tone: "error" },
          {
            label: "Pendientes",
            value: data ? Math.max(data.total - data.sent - data.failed, 0) : 0,
          },
        ]}
        actions={
          isBulkFinished(data) ? (
            <Button type="button" variant="outline" onClick={startOver}>
              <MailPlusIcon aria-hidden="true" />
              Redactar otro correo
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">
              Puedes salir de esta página: el envío continúa en segundo plano.
            </p>
          )
        }
      />
    );
  }

  const recipientSummary =
    mode === "role"
      ? role
        ? `Todas las personas activas con el rol ${role}`
        : "Sin destinatarios"
      : `${formatNumber(recipients.size)} ${recipients.size === 1 ? "persona seleccionada" : "personas seleccionadas"}`;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          review();
        }}
        className="flex flex-col gap-6 rounded-2xl border bg-card p-5 shadow-soft sm:p-6"
        aria-labelledby="composer-title"
      >
        <h2 id="composer-title" className="text-base font-semibold">
          Redactar correo
        </h2>

        {formError ? (
          <FormAlert tone="error" title="No pudimos enviar el correo">
            {formError}
          </FormAlert>
        ) : null}

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-medium">Destinatarios</legend>
          <Tabs
            value={mode}
            onValueChange={(value) => {
              setMode(value === "users" ? "users" : "role");
              setErrors((current) => ({ ...current, recipients: undefined }));
            }}
          >
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="role" className="data-active:border-border">
                Por rol
              </TabsTrigger>
              <TabsTrigger value="users" className="data-active:border-border">
                Por persona
              </TabsTrigger>
            </TabsList>
            <TabsContent value="role" className="pt-3">
              <Field
                data-invalid={
                  errors.recipients && mode === "role" ? true : undefined
                }
              >
                <FieldLabel htmlFor="bulk-recipients">Rol</FieldLabel>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger
                    id="bulk-recipients"
                    className="w-full data-[size=default]:h-10 sm:w-64"
                    aria-invalid={Boolean(errors.recipients) && mode === "role"}
                    aria-describedby={
                      errors.recipients ? "bulk-recipients-error" : undefined
                    }
                  >
                    <SelectValue placeholder="Selecciona un rol" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((item) => (
                      <SelectItem key={item.name} value={item.name}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.recipients && mode === "role" ? (
                  <FieldError id="bulk-recipients-error">
                    {errors.recipients}
                  </FieldError>
                ) : null}
              </Field>
            </TabsContent>
            <TabsContent value="users" className="pt-3">
              <RecipientPicker
                selected={recipients}
                onChange={setRecipients}
                error={mode === "users" ? errors.recipients : undefined}
              />
            </TabsContent>
          </Tabs>
        </fieldset>

        <Field data-invalid={errors.subject ? true : undefined}>
          <div className="flex items-baseline justify-between gap-3">
            <FieldLabel htmlFor="bulk-subject">Asunto</FieldLabel>
            <CharCounter
              id="bulk-subject-count"
              value={subject}
              max={MAX_SUBJECT_LENGTH}
            />
          </div>
          <Input
            id="bulk-subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            maxLength={MAX_SUBJECT_LENGTH}
            autoComplete="off"
            className="h-10"
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={cn(
              "bulk-subject-count",
              errors.subject && "bulk-subject-error",
            )}
          />
          {errors.subject ? (
            <FieldError id="bulk-subject-error">{errors.subject}</FieldError>
          ) : null}
        </Field>

        <Field data-invalid={errors.message ? true : undefined}>
          <div className="flex items-baseline justify-between gap-3">
            <FieldLabel htmlFor="bulk-message">Mensaje</FieldLabel>
            <CharCounter
              id="bulk-message-count"
              value={message}
              max={MAX_MESSAGE_LENGTH}
            />
          </div>
          <Textarea
            id="bulk-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={9}
            className="min-h-48"
            aria-invalid={Boolean(errors.message)}
            aria-describedby={cn(
              "bulk-message-hint bulk-message-count",
              errors.message && "bulk-message-error",
            )}
          />
          <FieldDescription id="bulk-message-hint">
            Solo texto plano: no se admite HTML ni archivos adjuntos. Los saltos
            de línea se respetan.
          </FieldDescription>
          {errors.message ? (
            <FieldError id="bulk-message-error">{errors.message}</FieldError>
          ) : null}
        </Field>

        <div>
          <Button type="submit" size="lg" className="h-10 w-full sm:w-auto">
            <SendIcon aria-hidden="true" />
            Revisar y enviar
          </Button>
        </div>
      </form>

      <aside
        aria-labelledby="preview-title"
        className="flex flex-col gap-3 xl:sticky xl:top-20 xl:self-start"
      >
        <h2 id="preview-title" className="text-base font-semibold">
          Vista previa
        </h2>
        <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
          <dl className="grid grid-cols-[4.5rem_1fr] gap-x-3 gap-y-1.5 border-b bg-muted/40 px-4 py-3 text-sm">
            <dt className="text-muted-foreground">De</dt>
            <dd className="truncate">{APP_NAME}</dd>
            <dt className="text-muted-foreground">Para</dt>
            <dd className="truncate">{recipientSummary}</dd>
            <dt className="text-muted-foreground">Asunto</dt>
            <dd className="truncate font-medium">
              {subject.trim() || "(sin asunto)"}
            </dd>
          </dl>
          <div className="min-h-48 px-4 py-4 text-sm leading-relaxed break-words whitespace-pre-wrap">
            {message.trim() ? (
              message
            ) : (
              <span className="text-muted-foreground">
                El mensaje aparecerá aquí tal como lo recibirán.
              </span>
            )}
          </div>
        </div>
      </aside>

      <AlertDialog
        open={pendingRequest !== null}
        onOpenChange={(open) => !open && !sending && setPendingRequest(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Enviar este correo?</AlertDialogTitle>
            <AlertDialogDescription>
              {recipientSummary}. Asunto: “{pendingRequest?.subject}”. Una vez
              enviado no se puede cancelar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={sending}>
              Volver a editar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={sending}
              onClick={(event) => {
                event.preventDefault();
                void confirmSend();
              }}
            >
              {sending ? (
                <Loader2Icon aria-hidden="true" className="animate-spin" />
              ) : (
                <SendIcon aria-hidden="true" />
              )}
              Enviar ahora
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
