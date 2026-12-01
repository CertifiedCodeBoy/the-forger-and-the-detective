import { gsap } from 'gsap';
import { DemoDashboard } from '../demo/DemoDashboard';
import { fadeOutLayer, motion, type SceneDef, type SceneViewProps } from '../engine/sceneManager';

// S7 DEMO "Catch the Fake" (HANDOFF §5). CP1: static skeleton.

function View({ nav }: SceneViewProps) {
  return <DemoDashboard talkStart={nav.talkStart} inactive={nav.grid || nav.screen !== 'none'} />;
}

export const s07: SceneDef = {
  id: 'S7',
  title: 'Demo — Catch the Fake',
  act: 2,
  steps: 0,
  notes: '',
  View,
  enter(ctx) {
    ctx.track(gsap.fromTo(ctx.layer, { opacity: 0 }, { opacity: 1, duration: motion.enter, ease: motion.ease }));
  },
  exit: fadeOutLayer,
  onStep() {},
  skipToEnd(ctx) {
    ctx.finishAll();
  },
};
