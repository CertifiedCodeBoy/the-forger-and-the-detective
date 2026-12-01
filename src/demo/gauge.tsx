import { en } from '../copy/en';

// P(fake) gauge (HANDOFF §5.3) as a linear scale. CP1: idle state only (marker at 0.5, no value).
// The 0.35–0.65 band is the "unsure" zone from §5.3.

export const SCALE_W = 496;

export function Gauge({ value }: { value?: number }) {
  const v = value ?? 0.5;
  return (
    <div className={`ev-gauge${value === undefined ? ' idle' : ''}`}>
      <div className="ev-gauge-value">{value === undefined ? '–' : value.toFixed(2)}</div>
      <div className="ev-scale">
        <span className="ev-band" />
        <span className="ev-needle" style={{ transform: `translateX(${v * SCALE_W}px)` }} />
      </div>
      <div className="ev-scale-ends">
        <span>{en.demo.gaugeReal}</span>
        <span>0.5</span>
        <span className="forger">{en.demo.gaugeFake}</span>
      </div>
    </div>
  );
}
