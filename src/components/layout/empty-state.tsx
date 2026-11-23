import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  /** Ilustración de marca (PNG en `public/illustrations`). Sustituye al icono; uso con moderación. */
  illustration?: "people-chain";
  /** Nivel del título según el contexto de la página. */
  headingLevel?: 2 | 3;
  className?: string;
  id?: string;
};

/** Estado vacío: icono Lucide (o ilustración de marca), título, texto accionable y acción. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  illustration,
  headingLevel = 2,
  className,
  id,
}: EmptyStateProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-5 rounded-2xl border border-dashed bg-card/60 px-6 py-12 text-center",
        illustration && "sm:flex-row sm:gap-10 sm:px-12 sm:text-left",
        className,
      )}
    >
      {illustration ? (
        <Image
          src="/illustrations/people-chain-orange.png"
          alt=""
          width={2503}
          height={2794}
          sizes="(min-width: 640px) 144px, 112px"
          className="w-28 shrink-0 sm:w-36"
        />
      ) : (
        <span
          aria-hidden="true"
          className="relative flex size-12 items-center justify-center rounded-2xl bg-accent text-primary"
        >
          <Icon className="size-6" strokeWidth={1.75} />
          <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-highlight ring-2 ring-card" />
        </span>
      )}
      <div
        className={cn(
          "flex max-w-md flex-col gap-2",
          illustration && "sm:max-w-lg",
        )}
      >
        <Heading id={id} className="text-lg font-semibold tracking-tight">
          {title}
        </Heading>
        {description ? (
          <p className="text-sm text-muted-foreground text-pretty">
            {description}
          </p>
        ) : null}
        {action ? (
          <div className={cn("mt-2", illustration && "sm:self-start")}>
            {action}
          </div>
        ) : null}
      </div>
    </div>
  );
}
