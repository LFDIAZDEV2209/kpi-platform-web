import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

type FormAlertProps = {
  tone: "error" | "success";
  title: string;
  children?: ReactNode;
  className?: string;
};

/** Alerta general de formulario. `role="alert"` (del componente base) la anuncia al aparecer. */
export function FormAlert({
  tone,
  title,
  children,
  className,
}: FormAlertProps) {
  const Icon = tone === "error" ? CircleAlertIcon : CircleCheckIcon;
  return (
    <Alert
      variant={tone === "error" ? "destructive" : "default"}
      className={cn(
        "px-3 py-2.5",
        tone === "error"
          ? "border-destructive/30 bg-destructive/5"
          : "border-brand/30 bg-accent",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={tone === "success" ? "text-brand" : undefined}
      />
      <AlertTitle>{title}</AlertTitle>
      {children ? <AlertDescription>{children}</AlertDescription> : null}
    </Alert>
  );
}
