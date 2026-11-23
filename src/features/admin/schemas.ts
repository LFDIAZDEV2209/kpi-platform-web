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
