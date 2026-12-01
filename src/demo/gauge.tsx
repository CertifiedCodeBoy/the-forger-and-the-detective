// P(fake) gauge (HANDOFF §5.3). CP1: idle state only (needle at 0.5, no value).
// Track = the robotics push-meter: cobalt (real) → grey → red (fake).

const W = 440;
const H = 284;
const CX = W / 2;
const CY = 220;
const R = 180;

function point(v: number, r: number): [number, number] {
  const a = Math.PI * (1 - v); // 0 → left, 1 → right
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
}

export function Gauge({ value = 0.5 }: { value?: number }) {
  const [x0, y0] = point(0, R);
  const [x1, y1] = point(1, R);
  const angle = (value - 0.5) * 180;
  return (
    <svg className="ds-gauge" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-label="P(fake) gauge">
      <defs>
        <linearGradient id="gauge-track" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--ds-cobalt)" />
          <stop offset="0.5" stopColor="#dde0e6" />
          <stop offset="1" stopColor="var(--ds-red)" />
        </linearGradient>
      </defs>
      <path
        d={`M ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1}`}
        fill="none"
        stroke="url(#gauge-track)"
        strokeWidth={22}
        strokeLinecap="round"
      />
      <text x={x0} y={y0 + 4} dy={22} textAnchor="middle" className="ds-gauge-end">
        REAL
      </text>
      <text x={x1} y={y1 + 4} dy={22} textAnchor="middle" className="ds-gauge-end">
        FAKE
      </text>
      <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
        <line x1={CX} y1={CY} x2={CX} y2={CY - R + 6} stroke="#fff" strokeWidth={12} strokeLinecap="round" />
        <line x1={CX} y1={CY} x2={CX} y2={CY - R + 6} stroke="var(--ds-ink)" strokeWidth={6} strokeLinecap="round" />
      </g>
      <circle cx={CX} cy={CY} r={14} fill="var(--ds-ink)" stroke="#fff" strokeWidth={4} />
      <text x={CX} y={CY + 62} textAnchor="middle" className="ds-gauge-value">
        —
      </text>
    </svg>
  );
}
