"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { forgotPassword } from "@/features/auth/api";
import { FormAlert } from "@/features/auth/components/form-alert";
import { FormField } from "@/features/auth/components/form-field";
import { messageForCode } from "@/features/auth/messages";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/features/auth/schemas";

export function ForgotPasswordForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const result = await forgotPassword(values);
    if (result.ok) {
      setSentTo(values.email);
      return;
    }
    setFormError(messageForCode(result.error.code));
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup className="gap-5">
        {sentTo ? (
          <FormAlert tone="success" title="Revisa tu correo">
            Si existe una cuenta asociada a{" "}
            <strong className="font-medium">{sentTo}</strong>, recibirás un
            enlace para restablecer tu contraseña en unos minutos.
          </FormAlert>
        ) : null}
        {formError ? (
          <FormAlert tone="error" title="No pudimos enviar el enlace">
            {formError}
          </FormAlert>
        ) : null}

        <FormField
          id="email"
          label="Correo electrónico"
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

        <Button
          type="submit"
          size="lg"
          className="h-11 w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : null}
          {isSubmitting
            ? "Enviando…"
            : sentTo
              ? "Reenviar enlace"
              : "Enviar enlace"}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          <Link
            href="/login"
            className="rounded-sm font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Volver a iniciar sesión
          </Link>
        </p>
      </FieldGroup>
    </form>
  );
}
