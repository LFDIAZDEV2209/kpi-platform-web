import { Badge } from "@/components/ui/badge";
import { isLockedOut } from "@/features/admin/format";
import type { UserSummary } from "@/types/admin";

/**
 * Estado legible sin depender solo del color: cada variante lleva texto y un punto con forma
 * distinta (relleno / hueco) para distinguirla también en escala de grises.
 */
export function UserStatusBadge({
  user,
}: {
  user: Pick<UserSummary, "isActive" | "emailConfirmed" | "lockoutEnd">;
}) {
  if (!user.isActive) {
    return (
      <Badge variant="outline" className="gap-1.5 text-muted-foreground">
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full border border-current"
        />
        Inactivo
      </Badge>
    );
  }
  if (isLockedOut(user.lockoutEnd)) {
    return (
      <Badge variant="destructive" className="gap-1.5">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        Bloqueado
      </Badge>
    );
  }
  if (!user.emailConfirmed) {
    return (
      <Badge variant="outline" className="gap-1.5">
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full border border-dashed border-current"
        />
        Pendiente de confirmar
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="gap-1.5">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
      Activo
    </Badge>
  );
}
