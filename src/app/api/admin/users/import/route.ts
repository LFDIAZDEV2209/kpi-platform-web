import { NextResponse } from "next/server";

import { ADMIN_API } from "@/lib/admin/api";
import { apiFetch } from "@/lib/api/client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { withAdmin } from "@/lib/bff/admin";
import { errorResponse } from "@/lib/bff/http";
import { MAX_IMPORT_BYTES, importFileSchema } from "@/features/admin/schemas";
import { importAcceptedSchema } from "@/types/admin";

/** Margen para cabeceras multipart sobre el tamaño máximo del archivo. */
const MULTIPART_OVERHEAD = 64 * 1024;

/**
 * POST /api/admin/users/import — recibe `multipart/form-data` con `file` (CSV, máx. 5 MB),
 * lo valida y lo reenvía al API (`users.import`). Responde `202 { jobId }`.
 */
export async function POST(request: Request) {
  return withAdmin(request, PERMISSIONS.usersImport, async ({ token }) => {
    const declared = Number(request.headers.get("content-length") ?? 0);
    if (declared > MAX_IMPORT_BYTES + MULTIPART_OVERHEAD) {
      return errorResponse({
        title: "Archivo demasiado grande",
        status: 413,
        code: "payload_too_large",
      });
    }

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return errorResponse({
        title: "Se esperaba multipart/form-data",
        status: 415,
        code: "unsupported_media_type",
      });
    }

    const file = importFileSchema.safeParse(form.get("file"));
    if (!file.success) {
      return errorResponse({
        title: "Archivo inválido",
        status: 400,
        code: "validation_error",
        errors: { file: file.error.issues.map((issue) => issue.message) },
      });
    }

    const upstream = new FormData();
    upstream.set("file", file.data, file.data.name);
    const result = await apiFetch(`${ADMIN_API}/users/import`, {
      method: "POST",
      token,
      form: upstream,
      timeoutMs: 30_000,
      schema: importAcceptedSchema,
    });
    return NextResponse.json({ jobId: result.jobId }, { status: 202 });
  });
}
