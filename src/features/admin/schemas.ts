import { z } from "zod";

/**
 * Schemas del área admin. Compartidos por formularios (cliente) y Route Handlers (BFF)
 * para que las reglas no diverjan.
 */

const email = z
  .string()
  .trim()
  .min(1, { error: "Ingresa el correo electrónico" })
  .max(254, { error: "El correo es demasiado largo" })
  .pipe(z.email({ error: "Ingresa un correo electrónico válido" }));

const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(1, { error: `Ingresa el ${label}` })
    .max(100, { error: `El ${label} es demasiado largo` });

const roleName = z.string().trim().min(1).max(64);

export const rolesSelectionSchema = z
  .array(roleName)
  .min(1, { error: "Selecciona al menos un rol" })
  .max(20, { error: "Demasiados roles seleccionados" })
  .transform((roles) => Array.from(new Set(roles)));

export const createUserSchema = z.object({
  email,
  firstName: personName("nombre"),
  lastName: personName("apellido"),
  roles: rolesSelectionSchema,
});
export type CreateUserInput = z.input<typeof createUserSchema>;
export type CreateUserRequest = z.output<typeof createUserSchema>;

export const updateRolesSchema = z.object({ roles: rolesSelectionSchema });
export type UpdateRolesInput = z.input<typeof updateRolesSchema>;

/** Identificador de usuario en rutas: se valida antes de interpolarlo en la URL del API. */
export const userIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9-]+$/, { error: "Identificador inválido" });

export const USER_STATUS_FILTERS = ["all", "active", "inactive"] as const;
export type UserStatusFilter = (typeof USER_STATUS_FILTERS)[number];
export const PAGE_SIZES = [10, 20, 50] as const;
export const DEFAULT_PAGE_SIZE = 20;

/**
 * Query de `/admin/users` desde `searchParams`. Tolerante: un valor inválido cae al default
 * en lugar de romper la página (son parámetros editables a mano en la URL).
 */
export const usersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  pageSize: z.coerce
    .number()
    .int()
    .refine((value) => (PAGE_SIZES as readonly number[]).includes(value))
    .catch(DEFAULT_PAGE_SIZE),
  search: z.string().trim().max(100).catch("").default(""),
  role: z.string().trim().max(64).catch("").default(""),
  status: z.enum(USER_STATUS_FILTERS).catch("all").default("all"),
});
export type UsersQuery = z.infer<typeof usersQuerySchema>;

/** Convierte la query de UI en los parámetros del API (`isActive` en vez de `status`). */
export function toApiUsersParams(query: UsersQuery): URLSearchParams {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  if (query.search) params.set("search", query.search);
  if (query.role) params.set("role", query.role);
  if (query.status !== "all")
    params.set("isActive", String(query.status === "active"));
  return params;
}

/* ───────────────────────── Importación CSV ───────────────────────── */

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
/** Tipos que los navegadores reportan para CSV (Windows/Excel usa `application/vnd.ms-excel`). */
const CSV_MIME_TYPES = new Set([
  "text/csv",
  "application/vnd.ms-excel",
  "text/plain",
  "",
]);
export const IMPORT_COLUMNS = [
  "email",
  "first_name",
  "last_name",
  "role",
] as const;

/** Validación del archivo antes de subirlo (cliente) y al recibirlo (BFF). */
export const importFileSchema = z
  .custom<File>(
    (value) => typeof File !== "undefined" && value instanceof File,
    {
      error: "Selecciona un archivo CSV",
    },
  )
  .refine((file) => file.size > 0, { error: "El archivo está vacío" })
  .refine((file) => file.size <= MAX_IMPORT_BYTES, {
    error: "El archivo supera el máximo de 5 MB",
  })
  .refine(
    (file) => /\.csv$/i.test(file.name) && CSV_MIME_TYPES.has(file.type),
    {
      error: "El archivo debe ser .csv",
    },
  );

export const importErrorsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  pageSize: z.coerce.number().int().min(1).max(100).catch(10),
});

/* ───────────────────────── Correos masivos ───────────────────────── */

export const MAX_RECIPIENTS = 1000;
export const MAX_SUBJECT_LENGTH = 150;
export const MAX_MESSAGE_LENGTH = 5000;

/** Detecta etiquetas HTML (`<b>`, `</p>`, `<!--`, `<img ...>`). El correo es solo texto plano. */
const HTML_TAG = /<\s*[a-z!/][^>]*>/i;
const noHtml = (label: string) =>
  z.string().refine((value) => !HTML_TAG.test(value), {
    error: `${label} no puede contener HTML; escribe solo texto`,
  });

export const bulkRecipientsSchema = z.union([
  z.object({ role: roleName, userIds: z.undefined().optional() }),
  z.object({
    role: z.undefined().optional(),
    userIds: z
      .array(userIdSchema)
      .min(1, { error: "Selecciona al menos un destinatario" })
      .max(MAX_RECIPIENTS, {
        error: `Máximo ${MAX_RECIPIENTS.toLocaleString("es-MX")} destinatarios`,
      })
      .transform((ids) => Array.from(new Set(ids))),
  }),
]);

export const bulkNotificationSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(1, { error: "Escribe el asunto" })
    .max(MAX_SUBJECT_LENGTH, {
      error: `Máximo ${MAX_SUBJECT_LENGTH} caracteres`,
    })
    .pipe(noHtml("El asunto")),
  message: z
    .string()
    .trim()
    .min(1, { error: "Escribe el mensaje" })
    .max(MAX_MESSAGE_LENGTH, {
      error: `Máximo ${MAX_MESSAGE_LENGTH.toLocaleString("es-MX")} caracteres`,
    })
    .pipe(noHtml("El mensaje")),
  recipients: bulkRecipientsSchema,
});
export type BulkNotificationInput = z.input<typeof bulkNotificationSchema>;
export type BulkNotificationRequest = z.output<typeof bulkNotificationSchema>;

/** Búsqueda de destinatarios desde el compositor (`GET /api/admin/users`). */
export const userSearchQuerySchema = z.object({
  search: z.string().trim().max(100).catch(""),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  pageSize: z.coerce.number().int().min(1).max(50).catch(20),
});

/* ───────────────────────── Solicitudes de acceso ───────────────────────── */

export const ACCESS_REQUEST_FILTERS = [
  "pending",
  "approved",
  "rejected",
  "all",
] as const;
export type AccessRequestFilter = (typeof ACCESS_REQUEST_FILTERS)[number];
export const REJECT_REASON_MAX = 500;

export const accessRequestsQuerySchema = z.object({
  status: z.enum(ACCESS_REQUEST_FILTERS).catch("pending").default("pending"),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});
export type AccessRequestsQuery = z.infer<typeof accessRequestsQuerySchema>;

export function toApiAccessRequestParams(
  query: AccessRequestsQuery,
  pageSize = 20,
): URLSearchParams {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(pageSize),
  });
  if (query.status !== "all") params.set("status", query.status);
  return params;
}

/** Aprobar: roles opcionales (el API asigna Employee si se omiten). */
export const approveAccessRequestSchema = z.object({
  roles: rolesSelectionSchema.optional(),
});
export type ApproveAccessRequest = z.output<typeof approveAccessRequestSchema>;

/** Rechazar: motivo opcional, texto plano. */
export const rejectAccessRequestSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(REJECT_REASON_MAX, { error: `Máximo ${REJECT_REASON_MAX} caracteres` })
    .optional()
    .transform((value) => (value ? value : undefined)),
});
export type RejectAccessRequest = z.output<typeof rejectAccessRequestSchema>;
