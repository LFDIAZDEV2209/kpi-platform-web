"use client";

import type { ReactNode } from "react";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";

export type ControlA11yProps = {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

type FormFieldProps = {
  id: string;
  label: ReactNode;
  error?: string;
  description?: ReactNode;
  /** Acción alineada a la derecha del label (p. ej. "¿Olvidaste tu contraseña?"). */
  labelAction?: ReactNode;
  children: (control: ControlA11yProps) => ReactNode;
};

/**
 * Campo accesible: label real asociado, descripción y error enlazados con
 * `aria-describedby`, y `aria-invalid` en el control. El control se recibe como render prop
 * para no acoplar este componente a `Input`, `PasswordInput` u otros.
 */
export function FormField({
  id,
  label,
  error,
  description,
  labelAction,
  children,
}: FormFieldProps) {
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy =
    [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <Field data-invalid={error ? true : undefined}>
      <div className="flex items-baseline justify-between gap-3">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {labelAction}
      </div>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy,
      })}
      {description ? (
        <FieldDescription id={descriptionId}>{description}</FieldDescription>
      ) : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </Field>
  );
}
