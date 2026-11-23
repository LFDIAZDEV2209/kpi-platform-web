import type { Metadata } from "next";

import { AuthHeading } from "@/features/auth/components/auth-heading";
import { FormAlert } from "@/features/auth/components/form-alert";
import { RequestAccessForm } from "@/features/auth/components/request-access-form";

export const metadata: Metadata = { title: "Solicitar acceso" };

export default function RequestAccessPage() {
  return (
    <>
      <AuthHeading
        title="Solicita acceso"
        description="Tu cuenta la gestiona Gestión Humana (RRHH). Si ya deberías tener acceso, envía tu solicitud y la revisarán."
      />
      <FormAlert
        tone="info"
        title="Este ERP no permite crear cuentas por cuenta propia"
        className="mb-6"
      >
        Los colaboradores se dan de alta o se aprueban desde administración.
      </FormAlert>
      <RequestAccessForm />
    </>
  );
}
