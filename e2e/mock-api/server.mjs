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

/** Handlers extra (fase 2: import y correos) se registran aquí. */
export const extraRoutes = [];

async function handle(req, res) {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  const path = url.pathname;

  if (path === "/health") return send(res, 200, { status: "ok" });
  if (!req.headers.authorization?.startsWith("Bearer ")) {
    return problem(res, 401, "invalid_token", "Unauthorized");
  }

  for (const route of extraRoutes) {
    const result = await route(req, res, url, {
      send,
      problem,
      readBody,
      readJson,
      paged,
    });
    if (result !== false) return;
  }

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
