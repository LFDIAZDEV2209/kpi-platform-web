"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { login } from "@/features/auth/api";
import { FormAlert } from "@/features/auth/components/form-alert";
import { FormField } from "@/features/auth/components/form-field";
import { PasswordInput } from "@/features/auth/components/password-input";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import { messageForCode } from "@/features/auth/messages";
import { loginSchema, type LoginInput } from "@/features/auth/schemas";
import { safeNextPath } from "@/lib/auth/redirect";

type LoginFormProps = {
  /** Ruta a la que volver tras el login (se revalida aquí también). */
  next?: string;
};

export function LoginForm({ next }: LoginFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const result = await login(values);
    if (result.ok) {
      setRedirecting(true);
      router.replace(safeNextPath(next));
      router.refresh();
      return;
    }
    const assigned = applyServerFieldErrors(setError, result.error.errors, [
      "email",
      "password",
    ]);
    if (!assigned) setFormError(messageForCode(result.error.code));
  });

  const busy = isSubmitting || redirecting;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-describedby={formError ? "login-error" : undefined}
    >
      <FieldGroup className="gap-5">
        {formError ? (
          <div id="login-error">
            <FormAlert tone="error" title="No pudimos iniciar sesión">
              {formError}
            </FormAlert>
          </div>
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
              autoComplete="username"
              className="h-10"
            />
          )}
        </FormField>

        <FormField
          id="password"
          label="Contraseña"
          error={errors.password?.message}
          labelAction={
            <Link
              href="/forgot-password"
              className="rounded-sm text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          }
        >
          {(a11y) => (
            <PasswordInput
              {...a11y}
              {...register("password")}
              autoComplete="current-password"
              className="h-10"
            />
          )}
        </FormField>

        <Button type="submit" size="lg" className="h-10 w-full" disabled={busy}>
          {busy ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : null}
          {redirecting
            ? "Entrando…"
            : isSubmitting
              ? "Verificando…"
              : "Iniciar sesión"}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          ¿No tienes cuenta?{" "}
          <Link
            href="/register"
            className="rounded-sm font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Crea una cuenta
          </Link>
        </p>
      </FieldGroup>
    </form>
  );
}
