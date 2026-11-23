"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, UserPlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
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
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { createUser } from "@/features/admin/api";
import { RolesChecklist } from "@/features/admin/components/roles-checklist";
import { adminMessageForCode } from "@/features/admin/messages";
import {
  createUserSchema,
  type CreateUserInput,
  type CreateUserRequest,
} from "@/features/admin/schemas";
import { FormAlert } from "@/features/auth/components/form-alert";
import { FormField } from "@/features/auth/components/form-field";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import type { Role } from "@/types/admin";

const EMPTY: CreateUserInput = {
  email: "",
  firstName: "",
  lastName: "",
  roles: [],
};

/** Alta de usuario. El API crea la cuenta y envía la invitación por correo. */
export function CreateUserDialog({ roles }: { roles: readonly Role[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserInput, unknown, CreateUserRequest>({
    resolver: zodResolver(createUserSchema),
    defaultValues: EMPTY,
  });

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      reset(EMPTY);
      setFormError(null);
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const result = await createUser(values);
    if (result.ok) {
      toast.success("Usuario creado", {
        description: `Enviamos una invitación a ${values.email}.`,
      });
      handleOpenChange(false);
      router.refresh();
      return;
    }
    if (result.error.code === "email_already_registered") {
      setError(
        "email",
        { type: "server", message: adminMessageForCode(result.error.code) },
        { shouldFocus: true },
      );
      return;
    }
    const assigned = applyServerFieldErrors(setError, result.error.errors, [
      "email",
      "firstName",
      "lastName",
      "roles",
    ]);
    if (!assigned) setFormError(adminMessageForCode(result.error.code));
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <UserPlusIcon aria-hidden="true" />
          Nuevo usuario
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nuevo usuario</DialogTitle>
          <DialogDescription>
            La persona recibirá un correo para confirmar su cuenta y definir su
            contraseña.
          </DialogDescription>
        </DialogHeader>

        <form id="create-user-form" onSubmit={onSubmit} noValidate>
          <FieldGroup className="gap-5">
            {formError ? (
              <FormAlert tone="error" title="No pudimos crear el usuario">
                {formError}
              </FormAlert>
            ) : null}

            <FormField
              id="new-user-email"
              label="Correo electrónico"
              error={errors.email?.message}
            >
              {(a11y) => (
                <Input
                  {...a11y}
                  {...register("email")}
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  className="h-10"
                />
              )}
            </FormField>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                id="new-user-first-name"
                label="Nombre"
                error={errors.firstName?.message}
              >
                {(a11y) => (
                  <Input
                    {...a11y}
                    {...register("firstName")}
                    autoComplete="off"
                    className="h-10"
                  />
                )}
              </FormField>
              <FormField
                id="new-user-last-name"
                label="Apellido"
                error={errors.lastName?.message}
              >
                {(a11y) => (
                  <Input
                    {...a11y}
                    {...register("lastName")}
                    autoComplete="off"
                    className="h-10"
                  />
                )}
              </FormField>
            </div>

            <Controller
              control={control}
              name="roles"
              render={({ field, fieldState }) => (
                <RolesChecklist
                  id="new-user-roles"
                  legend="Roles"
                  roles={roles}
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                />
              )}
            />
          </FieldGroup>
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button type="submit" form="create-user-form" disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2Icon aria-hidden="true" className="animate-spin" />
            ) : null}
            {isSubmitting ? "Creando…" : "Crear usuario"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
