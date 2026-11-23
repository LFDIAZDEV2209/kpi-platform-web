/** Formatos es-MX del área admin (zona horaria de producto). */

const dateFormatter = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "medium",
  timeZone: "America/Mexico_City",
});

const dateTimeFormatter = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Mexico_City",
});

const numberFormatter = new Intl.NumberFormat("es-MX");

export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : dateTimeFormatter.format(date);
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export function fullName(user: {
  firstName: string;
  lastName: string;
  email: string;
}): string {
  return `${user.firstName} ${user.lastName}`.trim() || user.email;
}

/** Bloqueo vigente por lockout (fecha futura). */
export function isLockedOut(
  lockoutEnd: string | null | undefined,
  now = Date.now(),
): boolean {
  if (!lockoutEnd) return false;
  const end = new Date(lockoutEnd).getTime();
  return !Number.isNaN(end) && end > now;
}
