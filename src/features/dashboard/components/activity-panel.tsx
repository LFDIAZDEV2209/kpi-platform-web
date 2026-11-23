import { cn } from "@/lib/utils";

/** Alturas y retrasos estáticos (clases literales para que Tailwind las genere). */
const BARS = [
  { height: "h-[38%]", delay: "[animation-delay:0ms]" },
  { height: "h-[62%]", delay: "[animation-delay:180ms]" },
  { height: "h-[46%]", delay: "[animation-delay:360ms]" },
  { height: "h-[78%]", delay: "[animation-delay:540ms]" },
  { height: "h-[55%]", delay: "[animation-delay:720ms]" },
  { height: "h-[88%]", delay: "[animation-delay:900ms]" },
  { height: "h-[64%]", delay: "[animation-delay:1080ms]" },
] as const;

/**
 * Panel de actividad sin datos: barras decorativas que "respiran" (no representan valores, son
 * `aria-hidden`) y un mensaje accionable. La animación se detiene con `prefers-reduced-motion`.
 */
export function ActivityPanel() {
  return (
    <section
      aria-labelledby="activity-title"
      className="flex flex-col gap-6 rounded-2xl border bg-card p-5 shadow-soft sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="activity-title"
          className="text-lg font-semibold tracking-tight"
        >
          Actividad reciente
        </h2>
        <span className="rounded-full bg-tile-yellow px-2.5 py-1 text-xs font-semibold text-tile-yellow-foreground">
          Este periodo
        </span>
      </div>

      <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div
          aria-hidden="true"
          className="flex h-36 items-end gap-2 rounded-2xl bg-muted/50 px-4 pt-4 pb-0 sm:h-44"
        >
          {BARS.map((bar, index) => (
            <span
              key={bar.delay}
              className={cn(
                "animate-bar-breathe flex-1 rounded-t-lg",
                bar.height,
                bar.delay,
                index % 3 === 2
                  ? "bg-highlight/70"
                  : "bg-brand-gradient opacity-35",
              )}
            />
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-base font-semibold">Aún no hay datos</h3>
          <p className="text-sm text-muted-foreground text-pretty">
            Cuando tu líder asigne indicadores y metas para este periodo, aquí
            verás el avance y los cambios recientes. Si esperabas verlos,
            confirma con Gestión Humana que tu usuario esté asociado a un
            colaborador.
          </p>
        </div>
      </div>
    </section>
  );
}
