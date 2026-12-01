import type { CSSProperties } from 'react';
import { gsap } from 'gsap';
import { en } from '../copy/en';
import { credits } from '../copy/credits';
import { motion, type SceneDef } from '../engine/sceneManager';

// S0 Title (HANDOFF §4.6). Idle: faint drifting letters. One click → title exits up → S1.

const DRIFT_COUNT = 38;
const HIDDEN_CHANT = 'SIUUU';
const CHANT_DURATION = 16;
const CHANT_DELAYS = [-3.6, -11.6] as const;

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const driftLetters = (() => {
  const r = rng(11);
  const pool = en.title.replace(/[^A-Za-z]/g, '');
  const background = Array.from({ length: DRIFT_COUNT - HIDDEN_CHANT.length * CHANT_DELAYS.length }, (_, i) => ({
    key: i,
    c: pool[Math.floor(r() * pool.length)] ?? 'G',
    x: r() * 1820 + 20,
    size: 24 + r() * 120,
    dx: (r() - 0.5) * 100,
    rot: (r() - 0.5) * 24,
    dur: 10 + r() * 13,
    delay: -r() * 16,
    stillY: r() * 980,
  }));
  // Match position, phase and fall speed so the letters travel as one row.
  const chant = CHANT_DELAYS.flatMap((delay, row) =>
    Array.from(HIDDEN_CHANT, (c, index) => ({
      key: background.length + row * HIDDEN_CHANT.length + index,
      c,
      x: 1420 + index * 38,
      size: 44,
      dx: -24,
      rot: 0,
      dur: CHANT_DURATION,
      delay,
      stillY: 118 + row * 780,
    })),
  );
  return [...background, ...chant];
})();

function creditLine(): string {
  return [credits.names.join(' · '), credits.module, credits.date].filter((s) => s.length > 0).join(' — ');
}

function View() {
  const line = creditLine();
  return (
    <div className="s0">
      <div className="s0-drift" aria-hidden>
        {driftLetters.map((l) => (
          <span
            key={l.key}
            style={
              {
                left: l.x,
                '--still-y': l.stillY + 'px',
                fontSize: l.size,
                animationDelay: `${l.delay}s`,
                '--dx': `${l.dx}px`,
                '--rot': `${l.rot}deg`,
                '--dur': `${l.dur}s`,
              } as CSSProperties
            }
          >
            {l.c}
          </span>
        ))}
      </div>
      <div className="s0-center" data-center>
        <h1 className="s0-title">{en.title}</h1>
        {line ? (
          <p className="s0-credits" data-credits>
            {line}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export const s00: SceneDef = {
  id: 'S0',
  title: 'Title',
  act: 1,
  steps: 0,
  notes: '',
  View,
  enter() {},
  exit(ctx) {
    const center = ctx.layer.querySelector('[data-center]');
    return new Promise<void>((resolve) => {
      ctx.track(
        gsap.to(center, { y: -40, opacity: 0, duration: motion.exit, ease: motion.ease, onComplete: resolve }),
      );
    });
  },
  onStep() {},
  skipToEnd(ctx) {
    ctx.finishAll();
  },
};
