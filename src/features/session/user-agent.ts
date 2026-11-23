/**
 * Descripción legible de un User-Agent ("Chrome en Windows"). Heurística deliberadamente
 * pequeña (sin dependencias): solo para mostrar, nunca para decisiones de seguridad.
 */

export type DeviceKind = "desktop" | "mobile" | "tablet" | "unknown";

export type DeviceDescription = {
  browser: string | null;
  os: string | null;
  kind: DeviceKind;
  label: string;
};

const BROWSERS: ReadonlyArray<[RegExp, string]> = [
  [/Edg(A|iOS)?\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/SamsungBrowser\//, "Samsung Internet"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/CriOS\/|Chrome\//, "Chrome"],
  [/Version\/[\d.]+.*Safari\//, "Safari"],
];

const SYSTEMS: ReadonlyArray<[RegExp, string]> = [
  [/Windows NT/, "Windows"],
  [/iPhone|iPad|iPod/, "iOS"],
  [/Android/, "Android"],
  [/Mac OS X|Macintosh/, "macOS"],
  [/CrOS/, "ChromeOS"],
  [/Linux/, "Linux"],
];

function match(
  table: ReadonlyArray<[RegExp, string]>,
  ua: string,
): string | null {
  for (const [pattern, name] of table) {
    if (pattern.test(ua)) return name;
  }
  return null;
}

export function describeUserAgent(
  userAgent: string | null | undefined,
): DeviceDescription {
  const ua = userAgent?.trim() ?? "";
  if (!ua)
    return {
      browser: null,
      os: null,
      kind: "unknown",
      label: "Dispositivo desconocido",
    };

  const browser = match(BROWSERS, ua);
  const os = match(SYSTEMS, ua);
  const kind: DeviceKind =
    /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))
      ? "tablet"
      : /Mobi|iPhone|iPod|Android/.test(ua)
        ? "mobile"
        : browser || os
          ? "desktop"
          : "unknown";

  const label =
    browser && os
      ? `${browser} en ${os}`
      : (browser ?? os ?? "Dispositivo desconocido");
  return { browser, os, kind, label };
}
