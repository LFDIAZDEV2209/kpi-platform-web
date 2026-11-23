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

/** Body que el BFF acepta y reenvía al API. */
export const registerRequestSchema = z.object({
  firstName: personName("nombre"),
  lastName: personName("apellido"),
  email,
  password: passwordPolicy,
});
export type RegisterRequest = z.infer<typeof registerRequestSchema>;

/** Formulario de registro: añade confirmación y términos (solo cliente). */
export const registerFormSchema = registerRequestSchema
  .extend({
    confirmPassword: z.string().min(1, { error: "Confirma tu contraseña" }),
    acceptTerms: z.boolean().refine((value) => value, {
      error: "Debes aceptar los términos y el aviso de privacidad",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "Las contraseñas no coinciden",
  });
export type RegisterFormInput = z.infer<typeof registerFormSchema>;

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
