/**
 * Mensajes es-MX por `code` estable del API/BFF. Nunca se muestra `detail` crudo del backend.
 */
const MESSAGES: Record<string, string> = {
  validation_error: "Revisa los campos marcados e inténtalo de nuevo.",
  invalid_credentials: "El correo o la contraseña no son correctos.",
  invalid_token: "Tu sesión expiró. Inicia sesión de nuevo.",
  refresh_reuse_detected:
    "Por seguridad cerramos tu sesión. Inicia sesión de nuevo.",
  unauthenticated: "Tu sesión expiró. Inicia sesión de nuevo.",
  email_not_confirmed:
    "Confirma tu correo antes de iniciar sesión. Revisa tu bandeja de entrada y la carpeta de spam.",
  forbidden: "No tienes permiso para realizar esta acción.",
  not_found: "No encontramos lo que buscabas.",
  email_already_registered:
    "Ya existe una cuenta con este correo. Inicia sesión o recupera tu contraseña.",
  account_locked:
    "Tu cuenta está bloqueada temporalmente por varios intentos fallidos. Intenta de nuevo en 15 minutos.",
  rate_limited:
    "Demasiados intentos en poco tiempo. Espera un momento y vuelve a intentarlo.",
  csrf_rejected:
    "No pudimos verificar el origen de la solicitud. Recarga la página e inténtalo de nuevo.",
  network_error:
    "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
  timeout: "El servidor tardó demasiado en responder. Inténtalo de nuevo.",
};

const FALLBACK =
  "Ocurrió un error inesperado. Inténtalo de nuevo en unos minutos.";

/** Mensajes específicos por contexto cuando el genérico sería ambiguo. */
const CONTEXT_OVERRIDES: Record<string, Record<string, string>> = {
  "reset-password": {
    validation_error:
      "El enlace no es válido o expiró, o la contraseña no cumple los requisitos. Solicita un enlace nuevo si el problema continúa.",
  },
  "change-password": {
    validation_error:
      "La contraseña actual no es correcta o la nueva no cumple los requisitos.",
  },
};

export function messageForCode(
  code: string,
  context?: keyof typeof CONTEXT_OVERRIDES,
): string {
  return (
    (context && CONTEXT_OVERRIDES[context]?.[code]) ??
    MESSAGES[code] ??
    FALLBACK
  );
}
