import { messageForCode } from "@/features/auth/messages";

/** Mensajes es-MX específicos del área admin; el resto cae en los mensajes comunes. */
const ADMIN_MESSAGES: Record<string, string> = {
  last_administrator:
    "No puedes dejar la plataforma sin administradores. Asigna el rol Administrator a otra persona antes de continuar.",
  email_already_registered: "Ya existe un usuario con este correo.",
  forbidden:
    "Tu cuenta no tiene permiso para esta acción. Pide acceso a un administrador.",
  not_found: "El usuario ya no existe. Actualiza la lista.",
  validation_error: "Revisa los datos e inténtalo de nuevo.",
  payload_too_large: "El archivo supera el tamaño máximo permitido (5 MB).",
  unsupported_media_type: "El archivo debe ser un CSV.",
};

export function adminMessageForCode(code: string): string {
  return ADMIN_MESSAGES[code] ?? messageForCode(code);
}
