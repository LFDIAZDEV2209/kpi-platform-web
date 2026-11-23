"use client";

import { CheckIcon, Loader2Icon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
  approveAccessRequest,
  rejectAccessRequest,
} from "@/features/admin/api";
import { AccessRequestStatusBadge } from "@/features/admin/components/access-request-status";
import { RolesChecklist } from "@/features/admin/components/roles-checklist";
import { formatDateTime, fullName } from "@/features/admin/format";
import { adminMessageForCode } from "@/features/admin/messages";
import {
  REJECT_REASON_MAX,
  approveAccessRequestSchema,
  rejectAccessRequestSchema,
} from "@/features/admin/schemas";
import type { AccessRequestItem, Role } from "@/types/admin";

const DEFAULT_ROLE = "Employee";

type Mode = "review" | "reject";

/** Rol por defecto al aprobar: Employee si existe en el catálogo. */
export function defaultApprovalRoles(roles: readonly Role[]): string[] {
  return roles.some((role) => role.name === DEFAULT_ROLE) ? [DEFAULT_ROLE] : [];
}

/**
 * Revisión de una solicitud: detalle (empresa, mensaje, fechas) y, si está pendiente, aprobar
 * con roles (por defecto Employee) o rechazar con motivo opcional. Tras aprobar, el API envía la
 * invitación por correo; la cola se refresca.
 */
export function ReviewAccessRequestDialog({
  request,
  roles,
}: {
  request: AccessRequestItem;
  roles: readonly Role[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("review");
  const [selectedRoles, setSelectedRoles] = useState<string[]>(() =>
    defaultApprovalRoles(roles),
  );
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  const name = fullName(request);
  const isPending = request.status === "pending";

  function handleOpenChange(next: boolean) {
    if (pending) return;
    setOpen(next);
    if (!next) {
      setMode("review");
      setSelectedRoles(defaultApprovalRoles(roles));
      setReason("");
      setFieldError(undefined);
    }
  }

  function approve() {
    const parsed = approveAccessRequestSchema.safeParse({
      roles: selectedRoles,
    });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message);
      return;
    }
    startTransition(async () => {
      const result = await approveAccessRequest(request.id, parsed.data.roles);
      if (!result.ok) {
        toast.error("No pudimos aprobar la solicitud", {
          description: adminMessageForCode(result.error.code),
        });
        return;
      }
      toast.success("Solicitud aprobada", {
        description: `Enviamos la invitación a ${request.email}.`,
      });
      setOpen(false);
      router.refresh();
    });
  }

  function reject() {
    const parsed = rejectAccessRequestSchema.safeParse({ reason });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message);
      return;
    }
    startTransition(async () => {
      const result = await rejectAccessRequest(request.id, parsed.data.reason);
      if (!result.ok) {
        toast.error("No pudimos rechazar la solicitud", {
          description: adminMessageForCode(result.error.code),
        });
        return;
      }
      toast.success("Solicitud rechazada", { description: name });
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant={isPending ? "default" : "outline"}
          aria-label={`Revisar solicitud de ${name}`}
        >
          {isPending ? "Revisar" : "Ver"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle>Solicitud de {name}</DialogTitle>
            <AccessRequestStatusBadge status={request.status} />
          </div>
          <DialogDescription>{request.email}</DialogDescription>
        </DialogHeader>

        <dl className="grid gap-3 rounded-xl bg-muted/50 p-4 text-sm sm:grid-cols-2">
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs font-medium text-muted-foreground">
              Empresa
            </dt>
            <dd>{request.companyName || "No indicada"}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs font-medium text-muted-foreground">
              Recibida
            </dt>
            <dd>
              <time dateTime={request.createdAt}>
                {formatDateTime(request.createdAt)}
              </time>
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 sm:col-span-2">
            <dt className="text-xs font-medium text-muted-foreground">
              Mensaje
            </dt>
            <dd className="break-words whitespace-pre-wrap">
              {request.message || (
                <span className="text-muted-foreground">Sin mensaje</span>
              )}
            </dd>
          </div>
          {request.reviewedAt ? (
            <div className="flex flex-col gap-0.5 sm:col-span-2">
              <dt className="text-xs font-medium text-muted-foreground">
                Revisión
              </dt>
              <dd>
                {formatDateTime(request.reviewedAt)}
                {request.reviewedBy ? ` · ${request.reviewedBy}` : null}
              </dd>
            </div>
          ) : null}
        </dl>

        {isPending && mode === "review" ? (
          <RolesChecklist
            id={`approve-roles-${request.id}`}
            legend="Roles al aprobar"
            roles={roles}
            value={selectedRoles}
            onChange={(next) => {
              setSelectedRoles(next);
              setFieldError(undefined);
            }}
            error={fieldError}
          />
        ) : null}

        {isPending && mode === "reject" ? (
          <div className="flex flex-col gap-2">
            <FieldLabel htmlFor={`reject-reason-${request.id}`}>
              Motivo del rechazo{" "}
              <span className="font-normal text-muted-foreground">
                (opcional)
              </span>
            </FieldLabel>
            <Textarea
              id={`reject-reason-${request.id}`}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setFieldError(undefined);
              }}
              maxLength={REJECT_REASON_MAX}
              rows={3}
              aria-describedby={`reject-reason-${request.id}-hint`}
              aria-invalid={Boolean(fieldError)}
            />
            <FieldDescription id={`reject-reason-${request.id}-hint`}>
              Queda en el registro de auditoría. {reason.length}/
              {REJECT_REASON_MAX}
            </FieldDescription>
            {fieldError ? <FieldError>{fieldError}</FieldError> : null}
          </div>
        ) : null}

        <DialogFooter>
          {!isPending ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Cerrar
            </Button>
          ) : mode === "review" ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMode("reject")}
                disabled={pending}
              >
                <XIcon aria-hidden="true" />
                Rechazar…
              </Button>
              <Button type="button" onClick={approve} disabled={pending}>
                {pending ? (
                  <Loader2Icon aria-hidden="true" className="animate-spin" />
                ) : (
                  <CheckIcon aria-hidden="true" />
                )}
                Aprobar e invitar
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMode("review")}
                disabled={pending}
              >
                Volver
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={reject}
                disabled={pending}
              >
                {pending ? (
                  <Loader2Icon aria-hidden="true" className="animate-spin" />
                ) : (
                  <XIcon aria-hidden="true" />
                )}
                Rechazar solicitud
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
