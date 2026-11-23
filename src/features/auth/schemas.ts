import { z } from "zod";

/**
 * Schemas de formularios de auth. Se comparten entre cliente (react-hook-form) y
 * Route Handlers (validación del body) para que las reglas no diverjan.
 */

const email = z
  .string()
  .trim()
  .min(1, { error: "Ingresa tu correo electrónico" })
  .max(254, { error: "El correo es demasiado largo" })
  .pipe(z.email({ error: "Ingresa un correo electrónico válido" }));

export const PASSWORD_HINT =
  "Mínimo 10 caracteres, con mayúscula, minúscula, número y símbolo.";

/** Política alineada con ASP.NET Identity del API (ej. `Str0ng!Passw0rd`). */
export const passwordPolicy = z
  .string()
  .min(10, { error: "Mínimo 10 caracteres" })
  .max(128, { error: "Máximo 128 caracteres" })
  .regex(/[a-z]/, { error: "Incluye al menos una minúscula" })
  .regex(/[A-Z]/, { error: "Incluye al menos una mayúscula" })
  .regex(/\d/, { error: "Incluye al menos un número" })
  .regex(/[^A-Za-z0-9]/, { error: "Incluye al menos un símbolo" });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: "Ingresa tu contraseña" }).max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(1, { error: `Ingresa tu ${label}` })
    .max(100, { error: `El ${label} es demasiado largo` });

export const ACCESS_REQUEST_MESSAGE_MAX = 1000;

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, { error: `${label} admite máximo ${max} caracteres` })
    .optional()
    .transform((value) => (value ? value : undefined));

/**
 * Solicitud de acceso (anónima). El ERP no permite autoregistro: RRHH aprueba o crea la cuenta.
 * Compartido por el formulario y por el BFF (`POST /api/auth/access-requests`).
 */
export const accessRequestSchema = z.object({
  email,
  firstName: personName("nombre"),
  lastName: personName("apellido"),
  companyName: optionalText(150, "La empresa"),
  message: optionalText(ACCESS_REQUEST_MESSAGE_MAX, "El mensaje").pipe(
    z
      .string()
      .refine((value) => !/<\s*[a-z!/][^>]*>/i.test(value), {
        error: "El mensaje no puede contener HTML",
      })
      .optional(),
  ),
});
export type AccessRequestInput = z.input<typeof accessRequestSchema>;
export type AccessRequest = z.output<typeof accessRequestSchema>;

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordRequestSchema = z.object({
  email,
  token: z.string().min(1, { error: "El enlace no es válido" }).max(2048),
  newPassword: passwordPolicy,
});
export type ResetPasswordRequest = z.infer<typeof resetPasswordRequestSchema>;

export const resetPasswordFormSchema = resetPasswordRequestSchema
  .extend({
    confirmPassword: z.string().min(1, { error: "Confirma tu contraseña" }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "Las contraseñas no coinciden",
  });
export type ResetPasswordFormInput = z.infer<typeof resetPasswordFormSchema>;

export const changePasswordRequestSchema = z.object({
  currentPassword: z
    .string()
    .min(1, { error: "Ingresa tu contraseña actual" })
    .max(128),
  newPassword: passwordPolicy,
});
export type ChangePasswordRequest = z.infer<typeof changePasswordRequestSchema>;

export const changePasswordFormSchema = changePasswordRequestSchema
  .extend({
    confirmPassword: z
      .string()
      .min(1, { error: "Confirma tu nueva contraseña" }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "Las contraseñas no coinciden",
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ["newPassword"],
    error: "La nueva contraseña debe ser distinta de la actual",
  });
export type ChangePasswordFormInput = z.infer<typeof changePasswordFormSchema>;
