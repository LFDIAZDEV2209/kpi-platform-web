import type { Metadata } from "next";

import { AuthHeading } from "@/features/auth/components/auth-heading";
import { FormAlert } from "@/features/auth/components/form-alert";
import { LoginForm } from "@/features/auth/components/login-form";
import {
  SESSION_END_MESSAGES,
  parseSessionEndReason,
} from "@/lib/auth/reasons";
import { safeNextPath } from "@/lib/auth/redirect";
import { firstParam, type SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const next = safeNextPath(firstParam(params.next));
  const reason = parseSessionEndReason(firstParam(params.reason));
  const notice = reason ? SESSION_END_MESSAGES[reason] : null;

  return (
    <>
      <AuthHeading
        title="Inicia sesión"
        description="Accede con tu correo corporativo para dar seguimiento a tus indicadores."
      />
      {notice ? (
        <FormAlert tone={notice.tone} title={notice.title} className="mb-6">
          {notice.body}
        </FormAlert>
      ) : null}
      <LoginForm next={next} />
    </>
  );
}
