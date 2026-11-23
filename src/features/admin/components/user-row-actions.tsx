"use client";

import {
  EllipsisIcon,
  KeyRoundIcon,
  Loader2Icon,
  ShieldCheckIcon,
  UserCheckIcon,
  UserXIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  resetUserPassword,
  setUserActive,
  updateUserRoles,
} from "@/features/admin/api";
import { RolesChecklist } from "@/features/admin/components/roles-checklist";
import { fullName } from "@/features/admin/format";
import { adminMessageForCode } from "@/features/admin/messages";
import { updateRolesSchema } from "@/features/admin/schemas";
import type { BffResult } from "@/lib/bff/browser";
import type { Role, UserSummary } from "@/types/admin";

type UserRowActionsProps = {
  user: UserSummary;
  roles: readonly Role[];
  /** La persona no puede desactivarse a sí misma desde aquí. */
  isSelf: boolean;
};

type DialogKind = "reset" | "toggle" | "roles" | null;

export function UserRowActions({ user, roles, isSelf }: UserRowActionsProps) {
  const router = useRouter();
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [pending, startTransition] = useTransition();
  const [selectedRoles, setSelectedRoles] = useState<string[]>(user.roles);
  const [rolesError, setRolesError] = useState<string | undefined>();
  const name = fullName(user);

  function run(
    action: () => Promise<BffResult<undefined>>,
    success: string,
    description?: string,
  ) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error("No se completó la acción", {
          description: adminMessageForCode(result.error.code),
        });
        return;
      }
      toast.success(success, { description });
      setDialog(null);
      router.refresh();
    });
  }

  function openRoles() {
    setSelectedRoles(user.roles);
    setRolesError(undefined);
    setDialog("roles");
  }

  function saveRoles() {
    const parsed = updateRolesSchema.safeParse({ roles: selectedRoles });
    if (!parsed.success) {
      setRolesError(parsed.error.issues[0]?.message);
      return;
    }
    run(
      () => updateUserRoles(user.id, parsed.data.roles),
      "Roles actualizados",
      name,
    );
  }

  const closeIfIdle = (open: boolean) => {
    if (!open && !pending) setDialog(null);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Acciones para ${name}`}
          >
            <EllipsisIcon aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={openRoles}>
            <ShieldCheckIcon aria-hidden="true" />
            Editar roles
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => setDialog("reset")}
            disabled={!user.isActive}
          >
            <KeyRoundIcon aria-hidden="true" />
            Restablecer contraseña
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {user.isActive ? (
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => setDialog("toggle")}
              disabled={isSelf}
            >
              <UserXIcon aria-hidden="true" />
              {isSelf ? "No puedes desactivarte" : "Desactivar"}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => setDialog("toggle")}>
              <UserCheckIcon aria-hidden="true" />
              Activar
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={dialog === "reset"} onOpenChange={closeIfIdle}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Restablecer la contraseña?</AlertDialogTitle>
            <AlertDialogDescription>
              Enviaremos a{" "}
              <strong className="font-medium text-foreground">
                {user.email}
              </strong>{" "}
              un enlace para crear una nueva contraseña. Su contraseña actual
              seguirá funcionando hasta que la cambie.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={(event) => {
                event.preventDefault();
                run(
                  () => resetUserPassword(user.id),
                  "Enlace enviado",
                  user.email,
                );
              }}
            >
              {pending ? (
                <Loader2Icon aria-hidden="true" className="animate-spin" />
              ) : null}
              Enviar enlace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={dialog === "toggle"} onOpenChange={closeIfIdle}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {user.isActive ? `¿Desactivar a ${name}?` : `¿Activar a ${name}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {user.isActive
                ? "No podrá iniciar sesión y sus sesiones abiertas dejarán de renovarse. Puedes reactivarla después."
                : "Podrá volver a iniciar sesión con sus credenciales actuales."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              variant={user.isActive ? "destructive" : "default"}
              onClick={(event) => {
                event.preventDefault();
                run(
                  () => setUserActive(user.id, !user.isActive),
                  user.isActive ? "Usuario desactivado" : "Usuario activado",
                  name,
                );
              }}
            >
              {pending ? (
                <Loader2Icon aria-hidden="true" className="animate-spin" />
              ) : null}
              {user.isActive ? "Desactivar" : "Activar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={dialog === "roles"} onOpenChange={closeIfIdle}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar roles</DialogTitle>
            <DialogDescription>
              {name} · {user.email}. Los cambios aplican en su siguiente
              renovación de sesión (máximo 15 minutos).
            </DialogDescription>
          </DialogHeader>
          <RolesChecklist
            id={`roles-${user.id}`}
            legend="Roles asignados"
            roles={roles}
            value={selectedRoles}
            onChange={(next) => {
              setSelectedRoles(next);
              setRolesError(undefined);
            }}
            error={rolesError}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialog(null)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button type="button" onClick={saveRoles} disabled={pending}>
              {pending ? (
                <Loader2Icon aria-hidden="true" className="animate-spin" />
              ) : null}
              Guardar roles
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
