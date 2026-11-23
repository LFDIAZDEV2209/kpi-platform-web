import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/site";

type BrandMarkProps = {
  className?: string;
  /** Oculta el nombre (solo el isotipo); el nombre queda para lectores de pantalla. */
  compact?: boolean;
  tone?: "default" | "inverse";
};

/** Isotipo: tres barras ascendentes con punto de señal sobre la meta. */
export function BrandMark({
  className,
  compact = false,
  tone = "default",
}: BrandMarkProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        className={cn(
          "size-8 shrink-0 rounded-md",
          tone === "inverse"
            ? "bg-panel-foreground text-panel"
            : "bg-primary text-primary-foreground",
        )}
      >
        <rect x="8" y="17" width="3.5" height="7" rx="1" fill="currentColor" />
        <rect
          x="14.25"
          y="13"
          width="3.5"
          height="11"
          rx="1"
          fill="currentColor"
        />
        <rect
          x="20.5"
          y="9.5"
          width="3.5"
          height="14.5"
          rx="1"
          fill="currentColor"
          opacity="0.55"
        />
        <circle cx="22.25" cy="6.75" r="1.75" className="fill-brand" />
      </svg>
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
