import { cn } from "@/lib/utils";

/**
 * Ilustración decorativa del panel de marca: barras que convergen hacia la meta.
 * Solo CSS (regla de iconos: sin <svg> a mano). No representa datos reales; es `aria-hidden`.
 * Las alturas son clases estáticas para que Tailwind las genere.
 */
const BARS = [
  "h-[22%]",
  "h-[30%]",
  "h-[26%]",
  "h-[40%]",
  "h-[36%]",
  "h-[52%]",
  "h-[47%]",
  "h-[63%]",
  "h-[58%]",
  "h-[74%]",
  "h-[70%]",
  "h-[86%]",
] as const;

const DELAYS = [
  "[animation-delay:0ms]",
  "[animation-delay:40ms]",
  "[animation-delay:80ms]",
  "[animation-delay:120ms]",
  "[animation-delay:160ms]",
  "[animation-delay:200ms]",
  "[animation-delay:240ms]",
  "[animation-delay:280ms]",
  "[animation-delay:320ms]",
  "[animation-delay:360ms]",
  "[animation-delay:400ms]",
  "[animation-delay:440ms]",
] as const;

export function BrandTrace() {
  return (
    <div aria-hidden="true" className="relative h-40 w-full">
      {/* Línea de meta */}
      <div className="absolute inset-x-0 top-[10%] border-t border-dashed border-panel-muted/60" />
      <span className="absolute top-[10%] right-0 -translate-y-[130%] font-mono text-[11px] tracking-[0.18em] text-panel-muted">
        META
      </span>

      {/* Serie */}
      <div className="absolute inset-x-0 bottom-3 top-0 flex items-end gap-[3%] px-[1%]">
        {BARS.map((height, index) => {
          const last = index === BARS.length - 1;
          return (
            <div
              key={height + index}
              className={cn(
                "animate-bar flex-1 origin-bottom rounded-t-[3px]",
                height,
                DELAYS[index],
                last ? "bg-panel-signal" : "bg-panel-signal/25",
              )}
            />
          );
        })}
      </div>

      {/* Eje con marcas */}
      <div className="absolute inset-x-0 bottom-0 h-3 border-t border-panel-muted/40 bg-[repeating-linear-gradient(to_right,var(--panel-line)_0,var(--panel-line)_1px,transparent_1px,transparent_8.333%)]" />
    </div>
  );
}
