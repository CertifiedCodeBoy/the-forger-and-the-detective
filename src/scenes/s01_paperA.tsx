import { useEffect, useState } from 'react';
import { gsap } from 'gsap';
import { en } from '../copy/en';
import { motion, showStep, type Ctx, type SceneDef } from '../engine/sceneManager';
import { flags } from '../fx/fx.config';
import { calmCrossfade, currentFlight, flightError, flightLoading, loadFlight, PaperFlight } from '../fx/paperFlight';

// S1 Paper A (HANDOFF §4.7a, ADDENDUM_01 §C6): the paper-flight score, frames 91–306.
// On entry the sheet falls from above the frame and the camera approaches the title after landing.
// The next beat follows the left column to the abstract and brings in the info lines.
// The next click starts S2 on frame 306, so nothing jumps.

const OFFSCREEN_FRAME = 103; // The sheet stays out of view here, just before it crosses the top edge.

/** Score frame driven by GSAP; applied to the flight whenever it is loaded. */
const play = { f: OFFSCREEN_FRAME };
const apply = (): void => currentFlight()?.setFrame(play.f);

function View() {
  const p = en.paperA;
  const [missing, setMissing] = useState<string | null>(flightError());
  useEffect(() => {
    let live = true;
    flightLoading()?.catch(() => {
      if (live) setMissing(flightError());
    });
    return () => {
      live = false;
    };
  }, []);
  return (
    <div className="s1">
      {missing ? <div className="flight-missing">{missing}</div> : null}
      <div className="s1-info">
        <p className="t" data-info>
          {p.title}
        </p>
        <p className="a" data-info>
          {p.authors}
        </p>
        <p className="v" data-info>
          {p.affiliation}
          <br />
          {p.venue}
          <br />
          {p.arxiv}
        </p>
        <p className="why" data-info>
          {p.why}
        </p>
      </div>
    </div>
  );
}

const info = (layer: HTMLElement) => layer.querySelectorAll('[data-info]');

function showFlight(ctx: Ctx): void {
  const canvas = ctx.stage.renderer.domElement;
  const on = (f: PaperFlight) => {
    if (!ctx.layer.isConnected) return;
    f.setVisible(true);
    apply();
  };
  const f = currentFlight();
  if (f) on(f);
  else void loadFlight(ctx.stage).then(on, () => undefined);
  gsap.set(canvas, { opacity: 1 });
}

function goTo(ctx: Ctx, frame: number, animate: boolean): void {
  gsap.killTweensOf(play);
  if (!animate) {
    play.f = frame;
    apply();
    return;
  }
  if (ctx.calm) {
    calmCrossfade(ctx.stage, ctx.layer, () => {
      play.f = frame;
      apply();
    });
    return;
  }
  ctx.track(
    gsap.to(play, {
      f: frame,
      duration: PaperFlight.seconds(play.f, frame),
      ease: 'none', // the score carries its own easing
      onUpdate: apply,
    }),
  );
}

let jumped = false;

export const s01: SceneDef = {
  id: 'S1',
  title: 'Paper A',
  act: 1,
  steps: 1,
  notes: '',
  View,
  enter(ctx) {
    play.f = OFFSCREEN_FRAME;
    gsap.set(info(ctx.layer), { opacity: 0 });
    showFlight(ctx);
    // Debug: ?scene=S1&f=200 holds an exact score frame (report stills).
    if (!jumped && flags.jump.scene === 'S1' && flags.jump.f !== null) {
      jumped = true;
      const f = flags.jump.f;
      setTimeout(() => {
        gsap.killTweensOf(play);
        play.f = f;
        apply();
      }, 0);
      return;
    }
    goTo(ctx, 224, ctx.entry === 'forward');
  },
  exit(ctx) {
    // The sheet stays exactly where it is; only the info lines leave.
    return new Promise((resolve) => {
      ctx.track(gsap.to(info(ctx.layer), { opacity: 0, duration: motion.exit, ease: motion.ease, onComplete: resolve }));
    });
  },
  onStep(n, dir, ctx) {
    if (dir === 1) ctx.finishAll();
    goTo(ctx, n > 0 ? 306 : 224, dir === 1);
    if (dir === 1 && n === 1) {
      // Lines arrive while the camera settles on the abstract.
      const lines = info(ctx.layer);
      ctx.track(
        gsap.fromTo(
          lines,
          { y: motion.stepY, opacity: 0 },
          { y: 0, opacity: 1, duration: motion.step, ease: motion.ease, stagger: 0.12, delay: ctx.calm ? 0 : 1.6 },
        ),
      );
    } else {
      showStep(ctx, info(ctx.layer), n >= 1, dir);
    }
  },
  skipToEnd(ctx) {
    ctx.finishAll();
    apply();
  },
};
