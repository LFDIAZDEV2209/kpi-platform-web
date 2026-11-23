import { ChevronRightIcon, MonitorSmartphoneIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { requireSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Mi perfil" };

const timeFormatter = new Intl.DateTimeFormat("es-MX", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Mexico_City",
  timeZoneName: "short",
});

function DataRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm break-words">{children}</dd>
    </div>
  );
}

export default async function ProfilePage() {
  const session = await requireSession();

  return (
    <>
      <PageHeader
        eyebrow="Cuenta"
        title="Mi perfil"
        description="Tus datos de acceso a la plataforma. Para corregir tu nombre o correo, contacta a tu administrador."
      />

      <div className="grid gap-6 items-start lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Datos de la cuenta</h2>
            </CardTitle>
            <CardDescription>Información de tu sesión actual.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="divide-y">
              <DataRow label="Nombre">{session.name || "—"}</DataRow>
              <DataRow label="Correo">{session.email}</DataRow>
              <DataRow label="Organización">
                {session.tenantName || "Sin organización asignada"}
              </DataRow>
              <DataRow label="Roles">
                {session.roles.length ? (
                  <ul className="flex flex-wrap gap-1.5">
                    {session.roles.map((role) => (
                      <li key={role}>
                        <Badge variant="secondary">{role}</Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  "Sin roles asignados"
                )}
              </DataRow>
              <DataRow label="Permisos">
                {session.permissions.includes("*") ? (
                  <Badge variant="secondary">Acceso total</Badge>
                ) : session.permissions.length ? (
                  <ul className="flex flex-wrap gap-1.5">
                    {session.permissions.map((permission) => (
                      <li key={permission}>
                        <Badge
                          variant="outline"
                          className="font-mono text-[0.7rem]"
                        >
                          {permission}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  "Sin permisos asignados"
                )}
              </DataRow>
              <DataRow label="Sesión vigente hasta">
                <time dateTime={new Date(session.expiresAt).toISOString()}>
                  {timeFormatter.format(session.expiresAt)}
                </time>
                <span className="text-muted-foreground">
                  {" "}
                  · se renueva automáticamente
                </span>
              </DataRow>
            </dl>
          </CardContent>
          <CardContent>
            <Link
              href="/settings/sessions"
              className="group flex items-center gap-3 rounded-xl border bg-muted/40 p-3.5 outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card text-primary shadow-soft"
              >
                <MonitorSmartphoneIcon className="size-5" strokeWidth={1.75} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-semibold">Sesiones activas</span>
                <span className="text-xs text-muted-foreground">
                  Revisa y cierra sesiones en otros dispositivos.
                </span>
              </span>
              <ChevronRightIcon
                aria-hidden="true"
                className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Cambiar contraseña</h2>
            </CardTitle>
            <CardDescription>
              Por seguridad, te pediremos tu contraseña actual.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
