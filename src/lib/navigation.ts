/**
 * Navegación completa (recarga el documento y descarta estado cliente). Se usa al terminar
 * sesión para no dejar datos del usuario en memoria. Aislada en un módulo para poder simularla
 * en tests (jsdom no implementa `location.assign`).
 */
export function hardNavigate(url: string): void {
  window.location.assign(url);
}

export function currentPathWithSearch(): string {
  return `${window.location.pathname}${window.location.search}`;
}
