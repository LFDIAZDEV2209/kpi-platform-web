import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccessRequestsTable } from "@/features/admin/components/access-requests-table";
import { defaultApprovalRoles } from "@/features/admin/components/review-access-request-dialog";
import {
  accessRequestsQuerySchema,
  approveAccessRequestSchema,
  rejectAccessRequestSchema,
  toApiAccessRequestParams,
} from "@/features/admin/schemas";
import type { AccessRequestItem, Role } from "@/types/admin";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));

const roles: Role[] = [
  { name: "Administrator", permissions: ["*"] },
  { name: "Manager", permissions: ["users.read"] },
  { name: "Employee", permissions: ["profile.read"] },
];

const requests: AccessRequestItem[] = [
  {
    id: "ar-nora",
    email: "nora.salas@peoplenet.com",
    firstName: "Nora",
    lastName: "Salas",
    companyName: "PeopleNet",
    message: "Ingresé al área de Nómina.",
    status: "pending",
    createdAt: "2026-11-22T15:10:00Z",
    reviewedAt: null,
    reviewedBy: null,
  },
  {
    id: "ar-elena",
    email: "elena.vega@peoplenet.com",
    firstName: "Elena",
    lastName: "Vega",
    companyName: null,
    message: null,
    status: "approved",
    createdAt: "2026-11-18T12:00:00Z",
    reviewedAt: "2026-11-18T16:30:00Z",
    reviewedBy: "ana.perez@peoplenet.com",
  },
];

beforeEach(() => refresh.mockReset());
afterEach(() => vi.restoreAllMocks());

describe("schemas de solicitudes", () => {
  it("la cola filtra por pendientes por defecto y tolera valores inválidos", () => {
    expect(accessRequestsQuerySchema.parse({})).toEqual({
      status: "pending",
      page: 1,
    });
    expect(
      accessRequestsQuerySchema.parse({ status: "borrado", page: "-1" }),
    ).toEqual({
      status: "pending",
      page: 1,
    });
    expect(
      Object.fromEntries(toApiAccessRequestParams({ status: "all", page: 2 })),
    ).toEqual({
      page: "2",
      pageSize: "20",
    });
  });

  it("aprobar acepta roles opcionales (al menos uno si se envían) y rechazar un motivo acotado", () => {
    expect(approveAccessRequestSchema.safeParse({}).success).toBe(true);
    expect(approveAccessRequestSchema.safeParse({ roles: [] }).success).toBe(
      false,
    );
    expect(rejectAccessRequestSchema.parse({ reason: "  " })).toEqual({});
    expect(
      rejectAccessRequestSchema.safeParse({ reason: "x".repeat(501) }).success,
    ).toBe(false);
  });

  it("el rol por defecto al aprobar es Employee si existe", () => {
    expect(defaultApprovalRoles(roles)).toEqual(["Employee"]);
    expect(
      defaultApprovalRoles([{ name: "Manager", permissions: [] }]),
    ).toEqual([]);
  });
});

describe("AccessRequestsTable", () => {
  it("lista solicitudes con estado legible y acción de revisión por fila", () => {
    render(
      <AccessRequestsTable
        requests={requests}
        roles={roles}
        caption="Solicitudes"
      />,
    );
    const table = screen.getByRole("table", { name: "Solicitudes" });
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(
      screen.getByRole("button", { name: "Revisar solicitud de Nora Salas" }),
    ).toHaveTextContent("Revisar");
    expect(
      screen.getByRole("button", { name: "Revisar solicitud de Elena Vega" }),
    ).toHaveTextContent("Ver");
  });

  it("aprueba con Employee preseleccionado, envía roles y refresca", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json({ userId: "u-1" }));
    const user = userEvent.setup();
    render(
      <AccessRequestsTable
        requests={requests}
        roles={roles}
        caption="Solicitudes"
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Revisar solicitud de Nora Salas" }),
    );
    const dialog = screen.getByRole("dialog", {
      name: /Solicitud de Nora Salas/,
    });
    expect(dialog).toHaveTextContent("Ingresé al área de Nómina.");
    expect(
      within(dialog).getByRole("checkbox", { name: /Employee/ }),
    ).toBeChecked();
    await user.click(within(dialog).getByRole("checkbox", { name: /Manager/ }));
    await user.click(
      within(dialog).getByRole("button", { name: "Aprobar e invitar" }),
    );

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    const [url, init] = fetchSpy.mock.calls[0] ?? [];
    expect(url).toBe("/api/admin/access-requests/ar-nora/approve");
    expect(JSON.parse(String(init?.body))).toEqual({
      roles: ["Employee", "Manager"],
    });
  });

  it("rechaza con motivo", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 204 }));
    const user = userEvent.setup();
    render(
      <AccessRequestsTable
        requests={requests}
        roles={roles}
        caption="Solicitudes"
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Revisar solicitud de Nora Salas" }),
    );
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Rechazar…" }));
    await user.type(
      within(dialog).getByLabelText(/Motivo del rechazo/),
      "No pertenece a la organización",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Rechazar solicitud" }),
    );

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    const [url, init] = fetchSpy.mock.calls[0] ?? [];
    expect(url).toBe("/api/admin/access-requests/ar-nora/reject");
    expect(JSON.parse(String(init?.body))).toEqual({
      reason: "No pertenece a la organización",
    });
  });

  it("una solicitud ya revisada solo se consulta (sin aprobar/rechazar)", async () => {
    const user = userEvent.setup();
    render(
      <AccessRequestsTable
        requests={requests}
        roles={roles}
        caption="Solicitudes"
      />,
    );
    await user.click(
      screen.getByRole("button", { name: "Revisar solicitud de Elena Vega" }),
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("ana.perez@peoplenet.com");
    expect(
      within(dialog).queryByRole("button", { name: "Aprobar e invitar" }),
    ).not.toBeInTheDocument();
  });
});
