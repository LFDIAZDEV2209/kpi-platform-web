import { CircleCheckIcon, CircleXIcon, ClockIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import type { AccessRequestStatus } from "@/types/admin";

const STATUS: Record<
  AccessRequestStatus,
  { label: string; icon: typeof ClockIcon; className: string }
> = {
  pending: {
    label: "Pendiente",
    icon: ClockIcon,
    className: "bg-tile-yellow text-tile-yellow-foreground",
  },
  approved: {
    label: "Aprobada",
    icon: CircleCheckIcon,
    className: "bg-tile-green text-tile-green-foreground",
  },
  rejected: {
    label: "Rechazada",
    icon: CircleXIcon,
    className: "bg-muted text-muted-foreground",
  },
};

export function accessRequestStatusLabel(status: AccessRequestStatus): string {
  return STATUS[status].label;
}

/** Chip de estado con texto e icono (no depende solo del color). */
export function AccessRequestStatusBadge({
  status,
}: {
  status: AccessRequestStatus;
}) {
  const { label, icon: Icon, className } = STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {label}
    </span>
  );
}
