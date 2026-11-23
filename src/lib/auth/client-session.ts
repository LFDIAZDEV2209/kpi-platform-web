import { loginUrlFor, type SessionEndReason } from "@/lib/auth/reasons";
import { currentPathWithSearch, hardNavigate } from "@/lib/navigation";

let redirecting = false;

/**
 * Manejo global de sesión perdida en el navegador: lleva a `/login?reason=…&next=<ruta>`
 * conservando la ruta actual (salvo en logout). Idempotente: varias peticiones que fallan a la
 * vez producen una sola navegación.
 */
export function redirectToLogin(reason: SessionEndReason = "expired"): void {
  if (redirecting) return;
  redirecting = true;
  hardNavigate(loginUrlFor(reason, currentPathWithSearch()));
}

/** Solo para tests: restablece el guardián de redirección. */
export function resetRedirectGuard(): void {
  redirecting = false;
}
