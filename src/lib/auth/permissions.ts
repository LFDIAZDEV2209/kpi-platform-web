/**
 * Permisos del token (`perm`). `Administrator` recibe `*` (comodín) desde el API.
 * Puro: usable en Server Components, Route Handlers, cliente y tests.
 * La autorización real la aplica el API; esto solo decide qué UI mostrar o bloquear.
 */

export const PERMISSIONS = {
  usersRead: "users.read",
  usersWrite: "users.write",
  usersImport: "users.import",
  notificationsSend: "notifications.send",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const WILDCARD_PERMISSION = "*";

type WithPermissions = { permissions: readonly string[] } | null | undefined;

export function hasPermission(
  subject: WithPermissions,
  permission: Permission,
): boolean {
  if (!subject) return false;
  return (
    subject.permissions.includes(WILDCARD_PERMISSION) ||
    subject.permissions.includes(permission)
  );
}

/** Capacidades del área admin derivadas de los permisos, para pasar a componentes cliente. */
export type AdminCapabilities = {
  canReadUsers: boolean;
  canWriteUsers: boolean;
  canImportUsers: boolean;
  canSendNotifications: boolean;
};

export function adminCapabilities(subject: WithPermissions): AdminCapabilities {
  return {
    canReadUsers: hasPermission(subject, PERMISSIONS.usersRead),
    canWriteUsers: hasPermission(subject, PERMISSIONS.usersWrite),
    canImportUsers: hasPermission(subject, PERMISSIONS.usersImport),
    canSendNotifications: hasPermission(subject, PERMISSIONS.notificationsSend),
  };
}
