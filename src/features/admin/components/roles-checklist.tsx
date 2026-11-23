"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/admin";

type RolesChecklistProps = {
  id: string;
  legend: string;
  roles: readonly Role[];
  value: readonly string[];
  onChange: (roles: string[]) => void;
  error?: string;
};

/** Grupo de checkboxes accesible (fieldset + legend) con resumen de permisos por rol. */
export function RolesChecklist({
  id,
  legend,
  roles,
  value,
  onChange,
  error,
}: RolesChecklistProps) {
  const errorId = error ? `${id}-error` : undefined;

  function toggle(role: string, checked: boolean) {
    onChange(
      checked ? [...value, role] : value.filter((item) => item !== role),
    );
  }

  return (
    <fieldset
      aria-describedby={errorId}

      className="flex flex-col gap-2"
    >
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <ul className="flex flex-col gap-1.5">
        {roles.map((role) => {
          const checkboxId = `${id}-${role.name}`;
          const summary = role.permissions.includes("*")
            ? "Acceso total"
            : role.permissions.join(", ") || "Sin permisos";
          return (
            <li key={role.name}>
              <label
                htmlFor={checkboxId}
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors hover:bg-muted/50 has-[[data-state=checked]]:border-brand/40 has-[[data-state=checked]]:bg-accent/60"
              >
                <Checkbox
                  id={checkboxId}
                  checked={value.includes(role.name)}
                  onCheckedChange={(checked) =>
                    toggle(role.name, checked === true)
                  }
                  className="mt-0.5"
                />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm font-medium">{role.name}</span>
                  <span
                    className={cn(
                      "truncate text-xs text-muted-foreground",
                      !role.permissions.includes("*") && "font-mono",
                    )}
                  >
                    {summary}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </fieldset>
  );
}
