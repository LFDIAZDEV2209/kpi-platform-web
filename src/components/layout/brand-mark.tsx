import Image from "next/image";

import { APP_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
  /** Solo el isotipo; el nombre queda disponible para lectores de pantalla. */
  compact?: boolean;
  /** `inverse`: sobre superficies azules de marca (isotipo en tile blanca, texto claro). */
  tone?: "default" | "inverse";
  /** Carga prioritaria (LCP) en pantallas donde el logo está sobre el pliegue. */
  priority?: boolean;
  size?: "md" | "lg";
};

/**
 * Marca PeopleNet: isotipo PNG oficial (`public/brand/peoplenet-mark.png`) + wordmark
 * "peoplenet" en texto real y el nombre del producto. Sin SVG a mano (regla de iconos).
 */
export function BrandMark({
  className,
  compact = false,
  tone = "default",
  priority = false,
  size = "md",
}: BrandMarkProps) {
  const inverse = tone === "inverse";
  const large = size === "lg";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-[11px]",
          large ? "size-11" : "size-9",
          inverse
            ? "bg-panel-foreground shadow-raised"
            : "bg-card ring-1 ring-border dark:bg-panel-foreground dark:ring-0",
        )}
      >
        <Image
          src="/brand/peoplenet-mark.png"
          alt=""
          width={128}
          height={139}
          priority={priority}
          sizes={large ? "32px" : "26px"}
          className={cn("h-auto", large ? "w-8" : "w-[26px]")}
        />
      </span>
      <span className={cn("flex flex-col leading-none", compact && "sr-only")}>
        <span
          className={cn(
            "font-semibold tracking-[-0.03em]",
            large ? "text-[1.35rem]" : "text-[1.08rem]",
            inverse ? "text-panel-foreground" : "text-foreground",
          )}
        >
          people
          <span className={inverse ? "text-panel-muted" : "text-primary"}>
            net
          </span>
        </span>
        <span
          className={cn(
            "mt-1 text-[0.66rem] font-semibold tracking-[0.14em] uppercase",
            inverse ? "text-panel-muted" : "text-muted-foreground",
          )}
        >
          {APP_NAME}
        </span>
      </span>
    </span>
  );
}
