import type { Metadata } from "next";

import { AuthHeading } from "@/features/auth/components/auth-heading";
import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function RegisterPage() {
  return (
    <>
      <AuthHeading
        title="Crea tu cuenta"
        description="Te enviaremos un correo para confirmar tu dirección antes del primer acceso."
      />
      <RegisterForm />
    </>
  );
}
