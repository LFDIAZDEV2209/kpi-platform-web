// Mock HTTP del API admin para e2e. Las lecturas admin se hacen en Server Components
// (servidor → API), que `page.route` no puede interceptar; este proceso sustituye al API real.
// Respuestas deterministas y sin estado compartido entre tests (las mutaciones no alteran la lista).
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_API_PORT ?? 4010);

export const ROLES = [
  { name: "Administrator", permissions: ["*"] },
  { name: "Manager", permissions: ["users.read", "kpis.read", "reports.read"] },
  { name: "Employee", permissions: ["profile.read", "profile.update"] },
];

const USERS = [
  {
    id: "u-admin",
    email: "ana.perez@peoplenet.com",
    firstName: "Ana",
    lastName: "Pérez",
    roles: ["Administrator"],
    isActive: true,
    emailConfirmed: true,
    lockoutEnd: null,
    createdAt: "2026-01-15T16:00:00Z",
  },
  {
    id: "u-manager",
    email: "luis.gomez@peoplenet.com",
    firstName: "Luis",
    lastName: "Gómez",
    roles: ["Manager"],
    isActive: true,
    emailConfirmed: true,
    lockoutEnd: null,
    createdAt: "2026-03-02T16:00:00Z",
  },
  {
    id: "u-pending",
    email: "maria.lopez@peoplenet.com",
    firstName: "María",
    lastName: "López",
    roles: ["Employee"],
    isActive: true,
    emailConfirmed: false,
    lockoutEnd: null,
    createdAt: "2026-10-20T16:00:00Z",
  },
  {
    id: "u-inactive",
    email: "jorge.ruiz@peoplenet.com",
    firstName: "Jorge",
    lastName: "Ruiz",
    roles: ["Employee"],
    isActive: false,
    emailConfirmed: true,
    lockoutEnd: null,
    createdAt: "2025-11-05T16:00:00Z",
  },
];

function send(res, status, body, headers = {}) {
  if (body === undefined) {
    res.writeHead(status, headers);
    res.end();
    return;
  }
  const isText = typeof body === "string";
  res.writeHead(status, {
    "Content-Type": isText
      ? (headers["Content-Type"] ?? "text/plain")
      : "application/json",
    ...headers,
  });
  res.end(isText ? body : JSON.stringify(body));
}

function problem(res, status, code, title) {
  send(res, status, { title, status, extensions: { code } }, {});
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

async function readJson(req) {
  const raw = (await readBody(req)).toString("utf8");
  return raw ? JSON.parse(raw) : undefined;
}

function paged(items, url) {
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const pageSize = Math.max(1, Number(url.searchParams.get("pageSize") ?? 20));
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page,
    pageSize,
    totalItems: items.length,
    totalPages: Math.ceil(items.length / pageSize),
  };
}

/* ── Importación y correos (fase 2): estado por job/batch para simular progreso ── */
let sequence = 0;
const importJobs = new Map();
const bulkBatches = new Map();
const IMPORT_ERRORS = [
  { rowNumber: 3, email: "sin-arroba.peoplenet.com", error: "Correo inválido" },
  {
    rowNumber: 5,
    email: "luis.gomez@peoplenet.com",
    error: "El correo ya está registrado",
  },
];

function importJobView(job) {
  const createdAt = "2026-11-23T17:00:00Z";
  if (job.failAll) {
    return {
      id: job.id,
      status: "failed",
      total: 0,
      processed: 0,
      succeeded: 0,
      failed: 0,
      createdAt,
      startedAt: createdAt,
      finishedAt: createdAt,
    };
  }
  if (job.polls <= 1) {
    return {
      id: job.id,
      status: "processing",
      total: 5,
      processed: 2,
      succeeded: 2,
      failed: 0,
      createdAt,
      startedAt: createdAt,
      finishedAt: null,
    };
  }
  return {
    id: job.id,
    status: "completed_with_errors",
    total: 5,
    processed: 5,
    succeeded: 3,
    failed: 2,
    createdAt,
    startedAt: createdAt,
    finishedAt: "2026-11-23T17:00:05Z",
  };
}

function bulkView(batch) {
  const createdAt = "2026-11-23T17:00:00Z";
  if (batch.polls <= 1) {
    return {
      id: batch.id,
      subject: batch.subject,
      status: "sending",
      total: batch.total,
      sent: Math.floor(batch.total / 2),
      failed: 0,
      createdAt,
      finishedAt: null,
    };
  }
  return {
    id: batch.id,
    subject: batch.subject,
    status: "completed",
    total: batch.total,
    sent: batch.total,
    failed: 0,
    createdAt,
    finishedAt: "2026-11-23T17:00:04Z",
  };
}

async function handlePhase2(req, res, url) {
  const path = url.pathname;
  const base = "/api/v1/admin";

  if (req.method === "POST" && path === `${base}/users/import`) {
    const type = req.headers["content-type"] ?? "";
    if (!type.startsWith("multipart/form-data")) {
      problem(res, 415, "unsupported_media_type", "Unsupported");
      return true;
    }
    const body = (await readBody(req)).toString("utf8");
    if (!body.includes('name="file"')) {
      problem(res, 400, "validation_error", "Missing file");
      return true;
    }
    sequence += 1;
    const id = `job-${sequence}`;
    importJobs.set(id, { id, polls: 0, failAll: body.includes("fail-all") });
    send(res, 202, { jobId: id });
    return true;
  }

  const importMatch = path.match(
    /^\/api\/v1\/admin\/users\/import\/([^/]+)(\/errors(\.csv)?)?$/,
  );
  if (req.method === "GET" && importMatch) {
    const [, id, errorsPart, csv] = importMatch;
    const job = importJobs.get(id);
    if (!job) {
      problem(res, 404, "not_found", "Job not found");
      return true;
    }
    if (!errorsPart) {
      job.polls += 1;
      send(res, 200, importJobView(job));
      return true;
    }
    if (csv) {
      const lines = [
        "rowNumber,email,error",
        ...IMPORT_ERRORS.map(
          (item) => `${item.rowNumber},${item.email},${item.error}`,
        ),
      ];
      send(res, 200, `${lines.join("\n")}\n`, { "Content-Type": "text/csv" });
      return true;
    }
    send(res, 200, paged(IMPORT_ERRORS, url));
    return true;
  }

  if (req.method === "POST" && path === `${base}/notifications/bulk`) {
    const body = await readJson(req);
    const total =
      body?.recipients?.userIds?.length ?? (body?.recipients?.role ? 42 : 0);
    if (!body?.subject || !body?.message || total === 0) {
      problem(res, 400, "validation_error", "Invalid bulk");
      return true;
    }
    sequence += 1;
    const id = `batch-${sequence}`;
    bulkBatches.set(id, { id, polls: 0, subject: body.subject, total });
    send(res, 202, { batchId: id, queued: total });
    return true;
  }

  const bulkMatch = path.match(
    /^\/api\/v1\/admin\/notifications\/bulk\/([^/]+)$/,
  );
  if (req.method === "GET" && bulkMatch) {
    const batch = bulkBatches.get(bulkMatch[1]);
    if (!batch) {
      problem(res, 404, "not_found", "Batch not found");
      return true;
    }
    batch.polls += 1;
    send(res, 200, bulkView(batch));
    return true;
  }

  return false;
}

/* ── Sesiones activas (tarea 0003): lista fija; DELETE responde 204 sin mutar estado. ── */
const SESSIONS = [
  {
    id: "s-current",
    createdAt: "2026-11-23T14:00:00Z",
    lastUsedAt: "2026-11-23T17:55:00Z",
    ipAddress: "189.203.14.22",
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
    current: true,
  },
  {
    id: "s-phone",
    createdAt: "2026-11-20T15:30:00Z",
    lastUsedAt: "2026-11-22T23:10:00Z",
    ipAddress: "187.190.40.7",
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
    current: false,
  },
  {
    id: "s-laptop",
    createdAt: "2026-11-02T13:00:00Z",
    lastUsedAt: "2026-11-15T19:45:00Z",
    ipAddress: null,
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
    current: false,
  },
];

function handleSessions(req, res, url) {
  const path = url.pathname;
  if (path === "/api/v1/auth/sessions") {
    if (req.method === "GET") {
      send(res, 200, { items: SESSIONS });
      return true;
    }
    if (req.method === "DELETE") {
      send(res, 204, undefined);
      return true;
    }
  }
  const match = path.match(/^\/api\/v1\/auth\/sessions\/([^/]+)$/);
  if (match && req.method === "DELETE") {
    const session = SESSIONS.find((item) => item.id === match[1]);
    if (!session) problem(res, 404, "not_found", "Session not found");
    else send(res, 204, undefined);
    return true;
  }
  return false;
}

/* ── Solicitudes de acceso (tarea 0004): fixtures fijos; aprobar/rechazar no mutan la lista. ── */
const ACCESS_REQUESTS = [
  {
    id: "ar-nora",
    email: "nora.salas@peoplenet.com",
    firstName: "Nora",
    lastName: "Salas",
    companyName: "PeopleNet",
    message: "Ingresé al área de Nómina esta semana; mi líder es Luis Gómez.",
    status: "pending",
    createdAt: "2026-11-22T15:10:00Z",
    reviewedAt: null,
    reviewedBy: null,
  },
  {
    id: "ar-ivan",
    email: "ivan.rios@contratista.mx",
    firstName: "Iván",
    lastName: "Ríos",
    companyName: null,
    message: null,
    status: "pending",
    createdAt: "2026-11-23T09:40:00Z",
    reviewedAt: null,
    reviewedBy: null,
  },
  {
    id: "ar-elena",
    email: "elena.vega@peoplenet.com",
    firstName: "Elena",
    lastName: "Vega",
    companyName: "PeopleNet",
    message: "Acceso para evaluaciones del Q4.",
    status: "approved",
    createdAt: "2026-11-18T12:00:00Z",
    reviewedAt: "2026-11-18T16:30:00Z",
    reviewedBy: "ana.perez@peoplenet.com",
  },
  {
    id: "ar-spam",
    email: "ventas@spam.example",
    firstName: "Ventas",
    lastName: "Online",
    companyName: "Spam S.A.",
    message: "Ofrecemos servicios.",
    status: "rejected",
    createdAt: "2026-11-15T08:00:00Z",
    reviewedAt: "2026-11-15T09:00:00Z",
    reviewedBy: "ana.perez@peoplenet.com",
  },
];

async function handleAccessRequests(req, res, url) {
  const path = url.pathname;
  if (req.method === "GET" && path === "/api/v1/admin/access-requests") {
    const status = url.searchParams.get("status");
    const items = ACCESS_REQUESTS.filter(
      (item) => !status || item.status === status,
    );
    send(res, 200, paged(items, url));
    return true;
  }
  const match = path.match(
    /^\/api\/v1\/admin\/access-requests\/([^/]+)\/(approve|reject)$/,
  );
  if (match && req.method === "POST") {
    const [, id, verb] = match;
    const item = ACCESS_REQUESTS.find((entry) => entry.id === id);
    if (!item) {
      problem(res, 404, "not_found", "Request not found");
      return true;
    }
    const body = (await readJson(req)) ?? {};
    if (verb === "approve") {
      if (body.roles !== undefined && !Array.isArray(body.roles)) {
        problem(res, 400, "validation_error", "roles must be an array");
        return true;
      }
      send(res, 200, { userId: `u-${id}` });
      return true;
    }
    send(res, 204, undefined);
    return true;
  }
  return false;
}

async function handle(req, res) {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  const path = url.pathname;

  if (path === "/health") return send(res, 200, { status: "ok" });

  // Solicitud de acceso: anónima (sin bearer). Mismo 202 exista o no el correo.
  if (req.method === "POST" && path === "/api/v1/auth/access-requests") {
    const body = await readJson(req);
    if (!body?.email || !body?.firstName || !body?.lastName) {
      return send(res, 400, {
        title: "Validation",
        status: 400,
        extensions: { code: "validation_error" },
        errors: { email: ["Required"] },
      });
    }
    if (String(body.email).startsWith("limite@")) {
      return problem(res, 429, "rate_limited", "Too many requests");
    }
    return send(res, 202, { status: "received" });
  }
  if (!req.headers.authorization?.startsWith("Bearer ")) {
    return problem(res, 401, "invalid_token", "Unauthorized");
  }

  if (handleSessions(req, res, url)) return;
  if (await handleAccessRequests(req, res, url)) return;
  if (await handlePhase2(req, res, url)) return;

  const base = "/api/v1/admin";
  if (req.method === "GET" && path === `${base}/roles`)
    return send(res, 200, ROLES);

  if (req.method === "GET" && path === `${base}/users`) {
    const search = (url.searchParams.get("search") ?? "").toLowerCase();
    const role = url.searchParams.get("role");
    const isActive = url.searchParams.get("isActive");
    const filtered = USERS.filter(
      (user) =>
        (!search ||
          `${user.firstName} ${user.lastName} ${user.email}`
            .toLowerCase()
            .includes(search)) &&
        (!role || user.roles.includes(role)) &&
        (isActive === null || String(user.isActive) === isActive),
    );
    return send(res, 200, paged(filtered, url));
  }

  if (req.method === "POST" && path === `${base}/users`) {
    const body = await readJson(req);
    if (USERS.some((user) => user.email === body?.email)) {
      return problem(res, 409, "email_already_registered", "Conflict");
    }
    return send(res, 201, { userId: "u-new" });
  }

  const action = path.match(
    /^\/api\/v1\/admin\/users\/([^/]+)\/(reset-password|activate|deactivate|roles)$/,
  );
  if (action) {
    const [, id, verb] = action;
    if (!USERS.some((user) => user.id === id))
      return problem(res, 404, "not_found", "Not found");
    if (verb === "deactivate" && id === "u-admin") {
      return problem(res, 409, "last_administrator", "Conflict");
    }
    if (verb === "reset-password") return send(res, 202, undefined);
    if (verb === "roles" && req.method === "PUT")
      return send(res, 204, undefined);
    if (req.method === "POST") return send(res, 204, undefined);
  }

  return problem(res, 404, "not_found", `No mock for ${req.method} ${path}`);
}

const server = createServer((req, res) => {
  handle(req, res).catch((error) => {
    send(res, 500, { title: "Mock error", status: 500, detail: String(error) });
  });
});

server.listen(PORT, () => {
  process.stdout.write(`mock-api listening on ${PORT}\n`);
});
