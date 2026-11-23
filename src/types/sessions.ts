import { z } from "zod";

/** Contrato `GET /api/v1/auth/sessions` (tarea 0003). */
export const authSessionSchema = z.object({
  id: z.string().min(1),
  createdAt: z.string(),
  lastUsedAt: z.string().nullable().optional(),
  ipAddress: z.string().nullable().optional(),
  userAgent: z.string().nullable().optional(),
  current: z.boolean().default(false),
});
export type AuthSession = z.infer<typeof authSessionSchema>;

export const authSessionsSchema = z.object({
  items: z.array(authSessionSchema),
});
export type AuthSessions = z.infer<typeof authSessionsSchema>;
