"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeftIcon,
  Loader2Icon,
  MailCheckIcon,
  SendIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { requestAccess } from "@/features/auth/api";
import { FormAlert } from "@/features/auth/components/form-alert";
import { FormField } from "@/features/auth/components/form-field";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import { messageForCode } from "@/features/auth/messages";
import {
  ACCESS_REQUEST_MESSAGE_MAX,
  accessRequestSchema,
  type AccessRequest,
  type AccessRequestInput,
} from "@/features/auth/schemas";
import { cn } from "@/lib/utils";

const EMPTY: AccessRequestInput = {
  email: "",
  firstName: "",
  lastName: "",
  companyName: "",
  message: "",
};

const linkClass =
  "rounded-sm font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Solicitud de acceso al ERP (sin autoregistro). La respuesta es la misma exista o no el correo,
 * para no revelar cuentas; RRHH revisa y, si aprueba, la persona recibe la invitación por correo.
 */
export function RequestAccessForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<AccessRequestInput, unknown, AccessRequest>({
    resolver: zodResolver(accessRequestSchema),
    defaultValues: EMPTY,
  });
  const messageLength = (useWatch({ control, name: "message" }) ?? "").length;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const result = await requestAccess(values);
    if (result.ok) {
      setSentTo(values.email);
      return;
    }
    const assigned = applyServerFieldErrors(setError, result.error.errors, [
      "email",
      "firstName",
      "lastName",
      "companyName",
      "message",
    ]);
    if (!assigned) setFormError(messageForCode(result.error.code));
  });

  if (sentTo) {
    return (
      <div role="status" className="flex flex-col gap-6">
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-2xl bg-tile-green text-tile-green-foreground"
        >
          <MailCheckIcon className="size-6" strokeWidth={1.75} />
        </span>
        <div className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold tracking-tight">
            Recibimos tu solicitud
          </h2>
          <p className="text-sm text-muted-foreground text-pretty">
            Gestión Humana revisará la solicitud de{" "}
            <span className="font-medium text-foreground">{sentTo}</span>. Si se
            aprueba, recibirás un correo con el enlace para activar tu cuenta.
            No necesitas volver a enviarla.
          </p>
        </div>
        <Button asChild size="lg" variant="outline" className="h-11 w-full">
          <Link href="/login">
            <ArrowLeftIcon aria-hidden="true" />
            Volver a iniciar sesión
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup className="gap-5">
        {formError ? (
          <FormAlert tone="error" title="No pudimos enviar tu solicitud">
            {formError}
          </FormAlert>
        ) : null}

        <FormField
          id="email"
          label="Correo corporativo"
          error={errors.email?.message}
        >
          {(a11y) => (
            <Input
              {...a11y}
              {...register("email")}
              type="email"
              inputMode="email"
              autoComplete="email"
              className="h-11"
            />
          )}
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="firstName"
            label="Nombre"
            error={errors.firstName?.message}
          >
            {(a11y) => (
              <Input
                {...a11y}
                {...register("firstName")}
                autoComplete="given-name"
                className="h-11"
              />
            )}
          </FormField>
          <FormField
            id="lastName"
            label="Apellido"
            error={errors.lastName?.message}
          >
            {(a11y) => (
              <Input
                {...a11y}
                {...register("lastName")}
                autoComplete="family-name"
                className="h-11"
              />
            )}
          </FormField>
        </div>

        <FormField
          id="companyName"
          label={
            <>
              Empresa{" "}
              <span className="font-normal text-muted-foreground">
                (opcional)
              </span>
            </>
          }
          error={errors.companyName?.message}
        >
          {(a11y) => (
            <Input
              {...a11y}
              {...register("companyName")}
              autoComplete="organization"
              className="h-11"
            />
          )}
        </FormField>

        <FormField
          id="message"
          label={
            <>
              Mensaje para RRHH{" "}
              <span className="font-normal text-muted-foreground">
                (opcional)
              </span>
            </>
          }
          description={
            <span className="flex justify-between gap-3">
              <span>Ej.: área, puesto o quién te pidió solicitar acceso.</span>
              <span
                className={cn(
                  "shrink-0 tabular-nums",
                  messageLength > ACCESS_REQUEST_MESSAGE_MAX * 0.9 &&
                    "text-destructive",
                )}
              >
                {messageLength}/{ACCESS_REQUEST_MESSAGE_MAX}
              </span>
            </span>
          }
          error={errors.message?.message}
        >
          {(a11y) => (
            <Textarea
              {...a11y}
              {...register("message")}
              rows={4}
              maxLength={ACCESS_REQUEST_MESSAGE_MAX}
              className="min-h-28"
            />
          )}
        </FormField>

        <Button
          type="submit"
          size="lg"
          className="h-11 w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : (
            <SendIcon aria-hidden="true" />
          )}
          {isSubmitting ? "Enviando…" : "Enviar solicitud"}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className={linkClass}>
            Inicia sesión
          </Link>
        </p>
      </FieldGroup>
    </form>
  );
}
