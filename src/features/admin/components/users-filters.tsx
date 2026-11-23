"use client";

import { Loader2Icon, SearchIcon, XIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
} from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  USER_STATUS_FILTERS,
  type UserStatusFilter,
  type UsersQuery,
} from "@/features/admin/schemas";
import type { Role } from "@/types/admin";

export const SEARCH_DEBOUNCE_MS = 350;
const ALL = "all";

type UsersFiltersProps = {
  roles: readonly Role[];
  query: Pick<UsersQuery, "search" | "role" | "status">;
};

const STATUS_LABELS: Record<UserStatusFilter, string> = {
  all: "Todos los estados",
  active: "Activos",
  inactive: "Inactivos",
};

/**
 * Filtros sincronizados con la URL (fuente de verdad: `searchParams`). Cada cambio vuelve a la
 * página 1. La búsqueda espera a que la persona deje de escribir antes de navegar.
 */
export function UsersFilters({ roles, query }: UsersFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(query.search);
  const lastPushed = useRef(query.search);

  function navigate(changes: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value && value !== ALL) params.set(key, value);
      else params.delete(key);
    }
    params.delete("page");
    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  const commitSearch = useEffectEvent((value: string) => {
    lastPushed.current = value;
    navigate({ search: value });
  });

  useEffect(() => {
    const value = search.trim();
    if (value === lastPushed.current) return;
    const timer = setTimeout(() => commitSearch(value), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const hasFilters = Boolean(
    query.search || query.role || query.status !== "all",
  );

  return (
    <div
      role="search"
      aria-label="Filtrar usuarios"
      aria-busy={pending}
      className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] lg:grid-cols-[minmax(0,22rem)_12rem_12rem_auto] lg:justify-start"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="users-search" className="sr-only">
          Buscar por nombre o correo
        </Label>
        <div className="relative">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="users-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre o correo"
            autoComplete="off"
            maxLength={100}
            className="h-10 pr-9 pl-9"
          />
          {pending ? (
            <Loader2Icon
              aria-hidden="true"
              className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
            />
          ) : null}
        </div>
      </div>

      <div>
        <Label htmlFor="users-role" className="sr-only">
          Rol
        </Label>
        <Select
          value={query.role || ALL}
          onValueChange={(value) => navigate({ role: value })}
        >
          <SelectTrigger
            id="users-role"
            className="w-full data-[size=default]:h-10 sm:w-44 lg:w-full"
          >
            <SelectValue placeholder="Todos los roles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos los roles</SelectItem>
            {roles.map((role) => (
              <SelectItem key={role.name} value={role.name}>
                {role.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="users-status" className="sr-only">
          Estado
        </Label>
        <Select
          value={query.status}
          onValueChange={(value) => navigate({ status: value })}
        >
          <SelectTrigger
            id="users-status"
            className="w-full data-[size=default]:h-10 sm:w-44 lg:w-full"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {USER_STATUS_FILTERS.map((status) => (
              <SelectItem key={status} value={status}>
                {STATUS_LABELS[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {hasFilters ? (
        <Button
          type="button"
          variant="ghost"
          className="h-10 justify-self-start"
          onClick={() => {
            setSearch("");
            lastPushed.current = "";
            navigate({ search: "", role: "", status: "" });
          }}
        >
          <XIcon aria-hidden="true" />
          Limpiar filtros
        </Button>
      ) : null}
    </div>
  );
}
