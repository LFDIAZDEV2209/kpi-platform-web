/**
 * Ilustración decorativa del panel de marca: una serie que converge hacia la meta.
 * No representa datos reales; es `aria-hidden`.
 */
const POINTS =
  "0,168 40,158 80,163 120,140 160,147 200,121 240,129 280,99 320,106 360,80 400,87 440,64 472,60";

const TICKS = Array.from({ length: 13 }, (_, index) => index * 40);

export function BrandTrace() {
  return (
    <svg
      viewBox="0 0 480 200"
      aria-hidden="true"
      className="w-full overflow-visible"
      fill="none"
    >
      <line
        x1="0"
        y1="190"
        x2="480"
        y2="190"
        className="stroke-panel-muted/40"
        strokeWidth="1"
      />
      {TICKS.map((x) => (
        <line
          key={x}
          x1={x}
          y1="186"
          x2={x}
          y2="194"
          className="stroke-panel-muted/40"
          strokeWidth="1"
        />
      ))}
      <line
        x1="0"
        y1="56"
        x2="480"
        y2="56"
        className="stroke-panel-muted/60"
        strokeWidth="1"
        strokeDasharray="4 6"
      />
      <text
        x="480"
        y="46"
        textAnchor="end"
        className="fill-panel-muted font-mono text-[11px] tracking-[0.18em]"
      >
        META
      </text>
      <polyline
        points={POINTS}
        pathLength={1}
        className="animate-trace stroke-panel-signal"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="472" cy="60" r="9" className="fill-panel-signal/15" />
      <circle cx="472" cy="60" r="3.5" className="fill-panel-signal" />
    </svg>
  );
}
