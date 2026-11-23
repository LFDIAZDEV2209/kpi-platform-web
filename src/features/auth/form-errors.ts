import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

/**
 * Traslada errores por campo del API (`errors`) al formulario. Solo aplica a campos
 * conocidos; devuelve `true` si asignó alguno (para no duplicar con la alerta general).
 */
export function applyServerFieldErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  errors: Record<string, string[]> | undefined,
  fields: ReadonlyArray<Path<T>>,
): boolean {
  if (!errors) return false;
  let applied = false;
  for (const field of fields) {
    const message = errors[field]?.[0];
    if (message) {
      setError(field, { type: "server", message }, { shouldFocus: !applied });
      applied = true;
    }
  }
  return applied;
}
