import type { ReactNode } from "react";

type PageHeaderProps = {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
};

/** Encabezado de página: jerarquía fuerte (32–36px), sección en azul de marca y acciones a la derecha. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-2">
        {eyebrow ? (
          <p className="text-sm font-semibold text-brand">{eyebrow}</p>
        ) : null}
        <h1 className="text-[1.85rem] leading-[1.1] font-semibold tracking-[-0.03em] sm:text-[2.25rem]">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-[0.95rem] text-muted-foreground text-pretty">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 gap-2 sm:pb-1">{actions}</div>
      ) : null}
    </div>
  );
}
