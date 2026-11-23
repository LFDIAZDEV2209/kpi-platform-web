import { z } from "zod";

/** Contratos del API admin (`/api/v1/admin`). Ver docs/tasks/0002-admin-users.md. */

export const pagedResultSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1),
    totalItems: z.number().int().min(0),
    totalPages: z.number().int().min(0),
  });

export type PagedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};

export const userSummarySchema = z.object({
  id: z.string().min(1),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  roles: z.array(z.string()).default([]),
  isActive: z.boolean(),
  emailConfirmed: z.boolean(),
  lockoutEnd: z.string().nullable().optional(),
  createdAt: z.string(),
});
export type UserSummary = z.infer<typeof userSummarySchema>;

export const usersPageSchema = pagedResultSchema(userSummarySchema);

export const roleSchema = z.object({
  name: z.string().min(1),
  permissions: z.array(z.string()).default([]),
});
export type Role = z.infer<typeof roleSchema>;
export const rolesSchema = z.array(roleSchema);

export const createdUserSchema = z.object({ userId: z.string().min(1) });

export const IMPORT_JOB_STATUSES = [
  "queued",
  "processing",
  "completed",
  "completed_with_errors",
  "failed",
] as const;
export type ImportJobStatus = (typeof IMPORT_JOB_STATUSES)[number];

export const importJobSchema = z.object({
  id: z.string().min(1),
  status: z.enum(IMPORT_JOB_STATUSES),
  total: z.number().int().min(0),
  processed: z.number().int().min(0),
  succeeded: z.number().int().min(0),
  failed: z.number().int().min(0),
  createdAt: z.string(),
  startedAt: z.string().nullable().optional(),
  finishedAt: z.string().nullable().optional(),
});
export type ImportJob = z.infer<typeof importJobSchema>;

export const importAcceptedSchema = z.object({ jobId: z.string().min(1) });

export const importErrorSchema = z.object({
  rowNumber: z.number().int(),
  email: z.string().nullable().optional(),
  error: z.string(),
});
export type ImportError = z.infer<typeof importErrorSchema>;
export const importErrorsPageSchema = pagedResultSchema(importErrorSchema);

/**
 * El contrato no enumera los estados del batch de correo. Se aceptan como string y la UI reconoce
 * los conocidos; uno desconocido se trata como "en curso" hasta que el API lo cierre.
 */
export const KNOWN_BULK_STATUSES = [
  "queued",
  "sending",
  "processing",
  "completed",
  "completed_with_errors",
  "failed",
] as const;

export const bulkAcceptedSchema = z.object({
  batchId: z.string().min(1),
  queued: z.number().int().min(0),
});

export const bulkBatchSchema = z.object({
  id: z.string().min(1),
  subject: z.string(),
  status: z.string().min(1),
  total: z.number().int().min(0),
  sent: z.number().int().min(0),
  failed: z.number().int().min(0),
  createdAt: z.string(),
  finishedAt: z.string().nullable().optional(),
});
export type BulkBatch = z.infer<typeof bulkBatchSchema>;

/* ───────────────────────── Solicitudes de acceso (tarea 0004) ───────────────────────── */

export const ACCESS_REQUEST_STATUSES = ["pending", "approved", "rejected"] as const;
export type AccessRequestStatus = (typeof ACCESS_REQUEST_STATUSES)[number];

export const accessRequestItemSchema = z.object({
  id: z.string().min(1),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  companyName: z.string().nullable().optional(),
  message: z.string().nullable().optional(),
  status: z.enum(ACCESS_REQUEST_STATUSES),
  createdAt: z.string(),
  reviewedAt: z.string().nullable().optional(),
  reviewedBy: z.string().nullable().optional(),
});
export type AccessRequestItem = z.infer<typeof accessRequestItemSchema>;
export const accessRequestsPageSchema = pagedResultSchema(accessRequestItemSchema);

export const approvedAccessRequestSchema = z.object({ userId: z.string().min(1) });
