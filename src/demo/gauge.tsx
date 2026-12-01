import { useEffect, useState } from 'react';
import { en } from '../copy/en';
import { flags } from '../fx/fx.config';

const SCALE_W = 496;
export function Gauge({ value, scanning = false }: { value?: number; scanning?: boolean }) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!scanning || flags.calm) return;
    let frame = 0;
    const tick = (time: number) => {
      setPhase(Math.sin(time * 0.001 * 8 * Math.PI * 2));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [scanning]);
  const v = scanning ? 0.5 + phase * 0.03 : value ?? 0.5;
  const tone = value === undefined || scanning ? 'idle' : value < 0.35 ? 'real' : value > 0.65 ? 'fake' : 'unsure';
  return <div className={'ev-gauge ' + tone + (scanning ? ' scanning' : '')}>
    <div className="ev-gauge-value">{scanning ? '…' : value?.toFixed(2) ?? '–'}</div>
    <div className="ev-scale"><span className="ev-band" />
      <span className="ev-needle" style={{ transform: 'translateX(' + v * SCALE_W + 'px)' }} />
    </div>
    <div className="ev-scale-ends"><span>{en.demo.gaugeReal}</span><span>0.5</span><span className="forger">{en.demo.gaugeFake}</span></div>
  </div>;
}
