"use client";

import { Building2Icon, LogOutIcon, UserRoundIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logout } from "@/features/auth/api";
import { loginUrlFor } from "@/lib/auth/reasons";

type UserMenuProps = {
  name: string;
  email: string;
  /** Organización (tenant) de la cuenta. */
  tenantName?: string;
};

export function initialsOf(name: string, email: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return email.charAt(0).toUpperCase() || "?";
  const first = parts[0]?.charAt(0) ?? "";
  const last =
    parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? "") : "";
  return (first + last).toUpperCase();
}

export function UserMenu({ name, email, tenantName }: UserMenuProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const displayName = name || email;

  function handleLogout() {
    startTransition(async () => {
      const result = await logout();
      if (!result.ok) {
        // Las cookies se borran en el servidor aunque el API falle; solo un error de red llega aquí.
        toast.error("No pudimos cerrar sesión", {
          description: "Revisa tu conexión e inténtalo de nuevo.",
        });
        return;
      }
      router.replace(loginUrlFor("logout"));
      router.refresh();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="h-11 gap-2.5 rounded-xl px-1.5 md:pr-3"
          aria-label={`Menú de usuario: ${displayName}`}
        >
          <Avatar
            aria-hidden="true"
            size="lg"
            className="rounded-[10px] after:rounded-[10px]"
          >
            <AvatarFallback
              data-initials={initialsOf(name, email)}
              className="rounded-[10px] bg-brand text-xs font-semibold text-brand-foreground before:content-[attr(data-initials)]"
            />
          </Avatar>
          <span className="hidden max-w-40 truncate text-sm font-medium md:inline">
            {displayName}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex flex-col gap-0.5 py-2 font-normal">
          <span className="truncate text-sm font-medium text-foreground">
            {displayName}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {email}
          </span>
          {tenantName ? (
            <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-tile-blue px-2 py-0.5 text-[0.7rem] font-semibold text-tile-blue-foreground">
              <Building2Icon aria-hidden="true" className="size-3" />
              {tenantName}
            </span>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/settings/profile">
              <UserRoundIcon aria-hidden="true" />
              Mi perfil
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={pending}
          onSelect={(event) => {
            event.preventDefault();
            handleLogout();
          }}
        >
          <LogOutIcon aria-hidden="true" />
          {pending ? "Cerrando sesión…" : "Cerrar sesión"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
