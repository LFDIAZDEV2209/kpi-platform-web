"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { resetPassword } from "@/features/auth/api";
import { FormAlert } from "@/features/auth/components/form-alert";
import { FormField } from "@/features/auth/components/form-field";
import { PasswordInput } from "@/features/auth/components/password-input";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import { messageForCode } from "@/features/auth/messages";
import {
  resetPasswordFormSchema,
  type ResetPasswordFormInput,
} from "@/features/auth/schemas";
import { PASSWORD_HINT } from "@/features/auth/schemas";

type ResetPasswordFormProps = {
  token: string;
  email?: string;
};

export function ResetPasswordForm({
  token,
  email = "",
}: ResetPasswordFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { email, token, newPassword: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async ({ email: address, newPassword }) => {
    setFormError(null);
    const result = await resetPassword({ email: address, token, newPassword });
    if (result.ok) {
      setDone(true);
      return;
    }
    const assigned = applyServerFieldErrors(setError, result.error.errors, [
      "email",
      "newPassword",
    ]);
    if (!assigned)
      setFormError(messageForCode(result.error.code, "reset-password"));
  });

  if (done) {
    return (
      <div className="flex flex-col gap-6">
        <FormAlert tone="success" title="Contraseña actualizada">
          Ya puedes iniciar sesión con tu nueva contraseña.
        </FormAlert>
        <Button asChild size="lg" className="h-11 w-full">
          <Link href="/login">Iniciar sesión</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup className="gap-5">
        {formError ? (
          <FormAlert tone="error" title="No pudimos restablecer tu contraseña">
            {formError}{" "}
            <Link href="/forgot-password">Solicitar un enlace nuevo</Link>
          </FormAlert>
        ) : null}

        <input type="hidden" {...register("token")} />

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
              autoComplete="username"
              className="h-11"
            />
          )}
        </FormField>

        <FormField
          id="newPassword"
          label="Nueva contraseña"
          description={PASSWORD_HINT}
          error={errors.newPassword?.message}
        >
          {(a11y) => (
            <PasswordInput
              {...a11y}
              {...register("newPassword")}
              autoComplete="new-password"
              className="h-11"
            />
          )}
        </FormField>

        <FormField
          id="confirmPassword"
          label="Confirmar contraseña"
          error={errors.confirmPassword?.message}
        >
          {(a11y) => (
            <PasswordInput
              {...a11y}
              {...register("confirmPassword")}
              autoComplete="new-password"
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
          {isSubmitting ? "Guardando…" : "Guardar contraseña"}
        </Button>
      </FieldGroup>
    </form>
  );
}
