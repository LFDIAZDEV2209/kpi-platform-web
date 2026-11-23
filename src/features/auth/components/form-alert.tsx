import { CircleAlertIcon, CircleCheckIcon, InfoIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

type Tone = "error" | "success" | "info";

type FormAlertProps = {
  tone: Tone;
  title: string;
  children?: ReactNode;
  className?: string;
};

const ICONS = {
  error: CircleAlertIcon,
  success: CircleCheckIcon,
  info: InfoIcon,
} as const;

/**
 * Alerta de formulario. Errores usan `role="alert"` (se anuncian al aparecer); éxito e
 * información usan `role="status"` (educado, no interrumpe al lector de pantalla).
 */
export function FormAlert({
  tone,
  title,
  children,
  className,
}: FormAlertProps) {
  const Icon = ICONS[tone];
  return (
    <Alert
      role={tone === "error" ? "alert" : "status"}
      variant={tone === "error" ? "destructive" : "default"}
      className={cn(
        "rounded-xl px-3.5 py-3",
        tone === "error" && "border-destructive/30 bg-destructive/5",
        tone === "success" && "border-success/30 bg-success/8",
        tone === "info" && "border-primary/25 bg-accent text-accent-foreground",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          tone === "success" && "text-success",
          tone === "info" && "text-primary",
        )}
      />
      <AlertTitle>{title}</AlertTitle>
      {children ? <AlertDescription>{children}</AlertDescription> : null}
    </Alert>
  );
}
