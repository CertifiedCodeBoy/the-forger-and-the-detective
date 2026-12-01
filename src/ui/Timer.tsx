import { useEffect, useState } from 'react';

/** Slot length (HANDOFF §2 O1: 20 min talk + Q&A). */
export const TALK_MINUTES = 20;

function fmt(ms: number): string {
  const s = Math.floor(Math.abs(ms) / 1000);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Re-renders 4×/s; returns ms elapsed since `start` (0 before the talk starts). */
export function useElapsed(start: number | null): number {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 250);
    return () => window.clearInterval(id);
  }, []);
  return start === null ? 0 : Math.max(0, now - start);
}

/** Countdown: green > 2 min left, amber < 2 min, --fake when over (§4.3). Starts on the first forward click. */
export function Timer({ start }: { start: number | null }) {
  const elapsed = useElapsed(start);
  const left = TALK_MINUTES * 60_000 - elapsed;
  const cls = left < 0 ? 'timer over' : left < 120_000 ? 'timer warn' : 'timer';
  return <div className={cls}>{left < 0 ? `+${fmt(left)}` : fmt(left)}</div>;
}

/** Elapsed talk time, for the demo header. */
export function ElapsedClock({ start }: { start: number | null }) {
  return <>{fmt(useElapsed(start))}</>;
}
