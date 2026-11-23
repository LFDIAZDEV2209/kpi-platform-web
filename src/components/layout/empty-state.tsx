import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  /** Nivel del título según el contexto de la página. */
  headingLevel?: 2 | 3;
  className?: string;
  id?: string;
};

/** Estado vacío diseñado: icono Lucide en tile con punto de señal, título, texto y acción. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  headingLevel = 2,
  className,
  id,
}: EmptyStateProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-5 rounded-xl border border-dashed px-6 py-14 text-center",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="relative flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground"
      >
        <Icon className="size-6" strokeWidth={1.75} />
        <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-brand ring-2 ring-background" />
      </span>
      <div className="flex max-w-md flex-col gap-2">
        <Heading id={id} className="text-base font-semibold">
          {title}
        </Heading>
        {description ? (
          <p className="text-sm text-muted-foreground text-pretty">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
