"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { changePassword } from "@/features/auth/api";
import { FormAlert } from "@/features/auth/components/form-alert";
import { FormField } from "@/features/auth/components/form-field";
import { PasswordInput } from "@/features/auth/components/password-input";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import { messageForCode } from "@/features/auth/messages";
import {
  changePasswordFormSchema,
  type ChangePasswordFormInput,
} from "@/features/auth/schemas";
import { PASSWORD_HINT } from "@/features/auth/schemas";

const EMPTY: ChangePasswordFormInput = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export function ChangePasswordForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormInput>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: EMPTY,
  });

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setFormError(null);
    const result = await changePassword({ currentPassword, newPassword });
    if (result.ok) {
      reset(EMPTY);
      toast.success("Contraseña actualizada", {
        description:
          "Usa tu nueva contraseña la próxima vez que inicies sesión.",
      });
      return;
    }
    if (
      result.error.code === "unauthenticated" ||
      result.error.code === "invalid_token"
    ) {
      router.replace("/login?next=%2Fsettings%2Fprofile");
      return;
    }
    const assigned = applyServerFieldErrors(setError, result.error.errors, [
      "currentPassword",
      "newPassword",
    ]);
    if (!assigned)
      setFormError(messageForCode(result.error.code, "change-password"));
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-md">
      <FieldGroup className="gap-5">
        {formError ? (
          <FormAlert tone="error" title="No pudimos cambiar tu contraseña">
            {formError}
          </FormAlert>
        ) : null}

        <FormField
          id="currentPassword"
          label="Contraseña actual"
          error={errors.currentPassword?.message}
        >
          {(a11y) => (
            <PasswordInput
              {...a11y}
              {...register("currentPassword")}
              autoComplete="current-password"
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
          label="Confirmar nueva contraseña"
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

        <div>
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full sm:w-auto"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <Loader2Icon aria-hidden="true" className="animate-spin" />
            ) : null}
            {isSubmitting ? "Actualizando…" : "Actualizar contraseña"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
