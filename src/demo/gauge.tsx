// P(fake) gauge (HANDOFF §5.3). CP1: idle state only (grey, needle at 0.5).

const W = 480;
const H = 290;
const CX = W / 2;
const CY = 246;
const R = 200;

function point(v: number, r: number): [number, number] {
  const a = Math.PI * (1 - v); // 0 → left, 1 → right
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
}

export function Gauge({ value = 0.5 }: { value?: number }) {
  const [x0, y0] = point(0, R);
  const [x1, y1] = point(1, R);
  const angle = (value - 0.5) * 180;
  return (
    <svg className="gauge" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-label="P(fake) gauge">
      <path
        d={`M ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1}`}
        fill="none"
        stroke="var(--border)"
        strokeWidth={14}
        strokeLinecap="round"
      />
      {[0, 0.35, 0.5, 0.65, 1].map((v) => {
        const [ax, ay] = point(v, R - 22);
        const [bx, by] = point(v, R - 36);
        return <line key={v} x1={ax} y1={ay} x2={bx} y2={by} stroke="var(--muted)" strokeWidth={2} />;
      })}
      {(
        [
          [0, x0, y0 + 32],
          [0.5, CX, CY - R - 18],
          [1, x1, y1 + 32],
        ] as const
      ).map(([v, tx, ty]) => (
        <text key={v} x={tx} y={ty} textAnchor="middle" className="gauge-tick">
          {String(v)}
        </text>
      ))}
      <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
        <line x1={CX} y1={CY} x2={CX} y2={CY - R + 30} stroke="var(--muted)" strokeWidth={4} strokeLinecap="round" />
      </g>
      <circle cx={CX} cy={CY} r={10} fill="var(--muted)" />
    </svg>
  );
}
