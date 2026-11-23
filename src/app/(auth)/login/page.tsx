import type { Metadata } from "next";

import { AuthHeading } from "@/features/auth/components/auth-heading";
import { LoginForm } from "@/features/auth/components/login-form";
import { safeNextPath } from "@/lib/auth/redirect";
import { firstParam, type SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const next = safeNextPath(firstParam((await searchParams).next));

  return (
    <>
      <AuthHeading
        title="Inicia sesión"
        description="Accede con tu correo corporativo para dar seguimiento a tus indicadores."
      />
      <LoginForm next={next} />
    </>
  );
}
