import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { FormAlert } from "@/features/auth/components/form-alert";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { firstParam, type SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Restablecer contraseña" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const token = firstParam(params.token)?.trim();
  const email = firstParam(params.email)?.trim();

  if (!token) {
    return (
      <>
        <AuthHeading title="Enlace no válido" />
        <div className="flex flex-col gap-6">
          <FormAlert tone="error" title="Falta el código de restablecimiento">
            Abre el enlace completo que recibiste por correo o solicita uno
            nuevo.
          </FormAlert>
          <Button asChild size="lg" className="h-10 w-full">
            <Link href="/forgot-password">Solicitar un enlace nuevo</Link>
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <AuthHeading
        title="Crea una nueva contraseña"
        description="Elige una contraseña que no hayas usado antes en esta plataforma."
      />
      <ResetPasswordForm token={token} email={email} />
    </>
  );
}
