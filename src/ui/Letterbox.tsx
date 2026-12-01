import { useLayoutEffect, useState, type ReactNode } from 'react';
import { DESIGN_H, DESIGN_W } from '../engine/stage';

/** Fixed 1920×1080 design canvas, uniformly scaled to fit, letterboxed with --bg (HANDOFF §4.2). */
export function Letterbox({ children, onScale }: { children: ReactNode; onScale: (s: number) => void }) {
  const [box, setBox] = useState({ s: 1, x: 0, y: 0 });
  useLayoutEffect(() => {
    const fit = (): void => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const s = Math.min(w / DESIGN_W, h / DESIGN_H);
      setBox({ s, x: (w - DESIGN_W * s) / 2, y: (h - DESIGN_H * s) / 2 });
      onScale(s);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [onScale]);
  return (
    <div className="viewport">
      <div className="frame" style={{ transform: `translate(${box.x}px, ${box.y}px) scale(${box.s})` }}>
        {children}
      </div>
    </div>
  );
}
