import { ChartNoAxesCombinedIcon } from "lucide-react";

import { APP_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
  /** Oculta el nombre (solo el isotipo); el nombre queda para lectores de pantalla. */
  compact?: boolean;
  tone?: "default" | "inverse";
};

/** Isotipo: icono Lucide de tendencia sobre tile de tinta, con punto de señal de marca. */
export function BrandMark({
  className,
  compact = false,
  tone = "default",
}: BrandMarkProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "relative flex size-8 shrink-0 items-center justify-center rounded-md",
          tone === "inverse"
            ? "bg-panel-foreground text-panel"
            : "bg-primary text-primary-foreground",
        )}
      >
        <ChartNoAxesCombinedIcon className="size-[1.1rem]" strokeWidth={2.25} />
        <span className="absolute top-1 right-1 size-1.5 rounded-full bg-brand" />
      </span>
      <span
        className={cn(
          "text-[0.95rem] font-semibold tracking-tight",
          compact && "sr-only",
        )}
      >
        {APP_NAME}
      </span>
    </span>
  );
}
