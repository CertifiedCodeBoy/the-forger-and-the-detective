import type { CSSProperties } from 'react';
import { gsap } from 'gsap';
import { en } from '../copy/en';
import { credits } from '../copy/credits';
import { motion, type SceneDef } from '../engine/sceneManager';

// S0 Title (HANDOFF §4.6). Idle: faint drifting letters. One click → title exits up → S1.

const DRIFT_COUNT = 34; // + 5 title words animating = 39 ≤ 40 animated nodes (§4.5)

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
  return Array.from({ length: DRIFT_COUNT }, (_, i) => ({
    key: i,
    c: pool[Math.floor(r() * pool.length)] ?? 'G',
    x: r() * 1820 + 20,
    y: r() * 980 + 20,
    size: 24 + r() * 120,
    dx: (r() - 0.5) * 160,
    dy: (r() - 0.5) * 120,
    rot: (r() - 0.5) * 24,
    dur: 16 + r() * 18,
    delay: -r() * 20,
  }));
})();

function creditLine(): string {
  return [credits.names.join(' · '), credits.module, credits.date].filter((s) => s.length > 0).join(' — ');
}

function View() {
  const words = en.title.split(' ');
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
                top: l.y,
                fontSize: l.size,
                animationDelay: `${l.delay}s`,
                '--dx': `${l.dx}px`,
                '--dy': `${l.dy}px`,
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
        <h1 className="s0-title">
          {words.map((w, i) => (
            <span key={i}>
              <span className="w" data-w>
                {w}
              </span>
              {i < words.length - 1 ? ' ' : null}
            </span>
          ))}
        </h1>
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
  enter(ctx) {
    const words = ctx.layer.querySelectorAll('[data-w]');
    ctx.track(
      gsap.fromTo(
        words,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: motion.enter, ease: motion.ease, stagger: motion.wordStagger },
      ),
    );
    const cr = ctx.layer.querySelector('[data-credits]');
    if (cr)
      ctx.track(
        gsap.fromTo(
          cr,
          { opacity: 0 },
          { opacity: 1, duration: motion.enter, ease: motion.ease, delay: words.length * motion.wordStagger },
        ),
      );
  },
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
