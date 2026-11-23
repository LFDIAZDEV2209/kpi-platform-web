"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, MailCheckIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { register as registerAccount } from "@/features/auth/api";
import { FormAlert } from "@/features/auth/components/form-alert";
import { FormField } from "@/features/auth/components/form-field";
import { PasswordInput } from "@/features/auth/components/password-input";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import { messageForCode } from "@/features/auth/messages";
import {
  PASSWORD_HINT,
  registerFormSchema,
  type RegisterFormInput,
} from "@/features/auth/schemas";

export function RegisterForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormInput>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  const onSubmit = handleSubmit(
    async ({ firstName, lastName, email, password }) => {
      setFormError(null);
      const result = await registerAccount({
        firstName,
        lastName,
        email,
        password,
      });
      if (result.ok) {
        setRegisteredEmail(email);
        return;
      }
      if (result.error.code === "email_already_registered") {
        setError(
          "email",
          { type: "server", message: messageForCode(result.error.code) },
          { shouldFocus: true },
        );
        return;
      }
      const assigned = applyServerFieldErrors(setError, result.error.errors, [
        "firstName",
        "lastName",
        "email",
        "password",
      ]);
      if (!assigned) setFormError(messageForCode(result.error.code));
    },
  );

  if (registeredEmail) {
    return (
      <div className="flex flex-col gap-6" role="status">
        <div className="flex size-11 items-center justify-center rounded-lg bg-accent text-brand">
          <MailCheckIcon aria-hidden="true" className="size-5" />
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold tracking-tight">
            Revisa tu correo
          </h2>
          <p className="text-sm text-muted-foreground">
            Enviamos un enlace de confirmación a{" "}
            <span className="font-medium text-foreground">
              {registeredEmail}
            </span>
            . Confírmalo para poder iniciar sesión. Si no lo ves en unos
            minutos, revisa la carpeta de spam.
          </p>
        </div>
        <Button asChild size="lg" className="h-11 w-full">
          <Link href="/login">Ir a iniciar sesión</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup className="gap-5">
        {formError ? (
          <FormAlert tone="error" title="No pudimos crear tu cuenta">
            {formError}
          </FormAlert>
        ) : null}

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

        <FormField
          id="password"
          label="Contraseña"
          description={PASSWORD_HINT}
          error={errors.password?.message}
        >
          {(a11y) => (
            <PasswordInput
              {...a11y}
              {...register("password")}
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

        <Controller
          control={control}
          name="acceptTerms"
          render={({ field, fieldState }) => (
            <Field
              orientation="horizontal"
              data-invalid={fieldState.error ? true : undefined}
            >
              <Checkbox
                id="acceptTerms"
                ref={field.ref}
                name={field.name}
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                onBlur={field.onBlur}
                aria-invalid={Boolean(fieldState.error)}
                aria-describedby={
                  fieldState.error ? "acceptTerms-error" : undefined
                }
              />
              <div className="flex flex-col gap-1.5">
                <FieldLabel
                  htmlFor="acceptTerms"
                  className="font-normal leading-snug"
                >
                  Acepto los términos de uso y el aviso de privacidad.
                </FieldLabel>
                {fieldState.error ? (
                  <FieldError id="acceptTerms-error">
                    {fieldState.error.message}
                  </FieldError>
                ) : null}
              </div>
            </Field>
          )}
        />

        <Button
          type="submit"
          size="lg"
          className="h-11 w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : null}
          {isSubmitting ? "Creando cuenta…" : "Crear cuenta"}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          ¿Ya tienes cuenta?{" "}
          <Link
            href="/login"
            className="rounded-sm font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Inicia sesión
          </Link>
        </p>
      </FieldGroup>
    </form>
  );
}
