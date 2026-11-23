/** Fechas de sesiones en es-MX. `now` llega del servidor para que SSR y cliente coincidan. */

const relative = new Intl.RelativeTimeFormat("es-MX", { numeric: "auto" });
const dateTime = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Mexico_City",
});

const UNITS: ReadonlyArray<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

export function formatRelative(
  iso: string | null | undefined,
  now: number,
): string {
  if (!iso) return "sin registro";
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "sin registro";
  const seconds = Math.round((time - now) / 1000);
  // Fechas futuras (desfase de reloj entre API y navegador) no tienen sentido como "dentro de".
  if (seconds > -60) return "hace un momento";
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size)
      return relative.format(Math.round(seconds / size), unit);
  }
  return "hace un momento";
}

export function formatSessionDate(iso: string | null | undefined): string {
  if (!iso) return "sin registro";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "sin registro" : dateTime.format(date);
}

/** Momento de la petición en servidor (aislado para mantener puros los componentes). */
export function requestTimestamp(): number {
  return Date.now();
}
