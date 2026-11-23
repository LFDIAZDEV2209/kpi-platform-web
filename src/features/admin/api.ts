import type {
  BulkNotificationRequest,
  CreateUserRequest,
} from "@/features/admin/schemas";
import { bffRequest, type BffResult } from "@/lib/bff/browser";
import {
  approvedAccessRequestSchema,
  bulkAcceptedSchema,
  bulkBatchSchema,
  createdUserSchema,
  importAcceptedSchema,
  importErrorsPageSchema,
  importJobSchema,
  usersPageSchema,
  type BulkBatch,
  type ImportError,
  type ImportJob,
  type PagedResult,
  type UserSummary,
} from "@/types/admin";

/** Cliente de las rutas BFF admin (navegador). Renueva sesión ante 401 y reintenta una vez. */

const withRetry = { retryOnUnauthorized: true } as const;

function userPath(id: string, action: string): string {
  return `/api/admin/users/${encodeURIComponent(id)}/${action}`;
}

export function createUser(
  input: CreateUserRequest,
): Promise<BffResult<{ userId: string }>> {
  return bffRequest("/api/admin/users", {
    json: input,
    schema: createdUserSchema,
    ...withRetry,
  });
}

export function resetUserPassword(id: string): Promise<BffResult<undefined>> {
  return bffRequest(userPath(id, "reset-password"), withRetry);
}

export function setUserActive(
  id: string,
  active: boolean,
): Promise<BffResult<undefined>> {
  return bffRequest(
    userPath(id, active ? "activate" : "deactivate"),
    withRetry,
  );
}

export function updateUserRoles(
  id: string,
  roles: string[],
): Promise<BffResult<undefined>> {
  return bffRequest(userPath(id, "roles"), {
    method: "PUT",
    json: { roles },
    ...withRetry,
  });
}

export function searchUsers(
  search: string,
  options: { signal?: AbortSignal } = {},
): Promise<BffResult<PagedResult<UserSummary>>> {
  const qs = new URLSearchParams({ pageSize: "20" });
  if (search) qs.set("search", search);
  return bffRequest(`/api/admin/users?${qs.toString()}`, {
    method: "GET",
    schema: usersPageSchema,
    signal: options.signal,
    ...withRetry,
  });
}

/* Importación */

export function uploadImport(
  file: File,
): Promise<BffResult<{ jobId: string }>> {
  const form = new FormData();
  form.set("file", file, file.name);
  return bffRequest("/api/admin/users/import", {
    form,
    schema: importAcceptedSchema,
    ...withRetry,
  });
}

export function importJobPath(jobId: string): string {
  return `/api/admin/users/import/${encodeURIComponent(jobId)}`;
}

export function getImportJob(
  jobId: string,
  options: { signal?: AbortSignal } = {},
): Promise<BffResult<ImportJob>> {
  return bffRequest(importJobPath(jobId), {
    method: "GET",
    schema: importJobSchema,
    signal: options.signal,
    ...withRetry,
  });
}

export function getImportErrors(
  jobId: string,
  page: number,
  options: { signal?: AbortSignal; pageSize?: number } = {},
): Promise<BffResult<PagedResult<ImportError>>> {
  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(options.pageSize ?? 10),
  });
  return bffRequest(`${importJobPath(jobId)}/errors?${qs.toString()}`, {
    method: "GET",
    schema: importErrorsPageSchema,
    signal: options.signal,
    ...withRetry,
  });
}

/* Correos masivos */

export function sendBulkNotification(
  input: BulkNotificationRequest,
): Promise<BffResult<{ batchId: string; queued: number }>> {
  return bffRequest("/api/admin/notifications/bulk", {
    json: input,
    schema: bulkAcceptedSchema,
    ...withRetry,
  });
}

export function getBulkBatch(
  batchId: string,
  options: { signal?: AbortSignal } = {},
): Promise<BffResult<BulkBatch>> {
  return bffRequest(
    `/api/admin/notifications/bulk/${encodeURIComponent(batchId)}`,
    {
      method: "GET",
      schema: bulkBatchSchema,
      signal: options.signal,
      ...withRetry,
    },
  );
}

/* Solicitudes de acceso */

export function approveAccessRequest(
  id: string,
  roles: string[] | undefined,
): Promise<BffResult<{ userId: string }>> {
  return bffRequest(
    `/api/admin/access-requests/${encodeURIComponent(id)}/approve`,
    {
      json: roles && roles.length > 0 ? { roles } : {},
      schema: approvedAccessRequestSchema,
      ...withRetry,
    },
  );
}

export function rejectAccessRequest(
  id: string,
  reason: string | undefined,
): Promise<BffResult<undefined>> {
  return bffRequest(
    `/api/admin/access-requests/${encodeURIComponent(id)}/reject`,
    {
      json: reason ? { reason } : {},
      ...withRetry,
    },
  );
}
