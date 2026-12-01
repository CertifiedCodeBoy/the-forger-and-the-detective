import type { ComponentType } from 'react';
import { gsap } from 'gsap';
import type { Stage } from './stage';
import { clock } from './clock';
import { CustomEase } from 'gsap/CustomEase';
import { flags } from '../fx/fx.config';

gsap.registerPlugin(CustomEase);

/** Motion rules (HANDOFF §4.5). Durations in seconds. */
export const motion = {
  ease: CustomEase.create('ui', '.22,1,.36,1'),
  enter: 0.48,
  exit: 0.28,
  step: 0.36,
  stepY: 24,
  wordStagger: 0.028,
  backFade: 0.12,
};

/** Fade the whole scene layer out (default exit, 280ms). */
export function fadeOutLayer(ctx: Ctx): Promise<void> {
  return new Promise((resolve) => {
    ctx.track(
      gsap.to(ctx.layer, {
        opacity: 0,
        duration: motion.exit,
        ease: motion.ease,
        onComplete: resolve,
      }),
    );
  });
}

/** Default in-scene step: rise 24px + fade in (forward) or quick snap-fade (back). */
export function showStep(ctx: Ctx, targets: gsap.TweenTarget, visible: boolean, dir: 1 | -1): void {
  if (dir === 1 && visible) {
    ctx.track(
      gsap.fromTo(
        targets,
        { y: motion.stepY, opacity: 0 },
        { y: 0, opacity: 1, duration: motion.step, ease: motion.ease, stagger: 0.06 },
      ),
    );
  } else {
    gsap.set(targets, { y: 0 });
    ctx.track(gsap.to(targets, { opacity: visible ? 1 : 0, duration: dir === -1 ? motion.backFade : motion.exit }));
  }
}

/** Per-scene context handed to every Scene method. */
export interface Ctx {
  /** The scene's DOM layer (its View is mounted inside). */
  layer: HTMLElement;
  stage: Stage;
  calm: boolean;
  /** 'back' when the scene is entered by going back (it will be snapped to its end state). */
  entry: 'forward' | 'back';
  readonly origin: { x: number; y: number };
  /** Register a one-shot animation so Shift+→ / navigation can finish or kill it. */
  track<T extends gsap.core.Animation>(anim: T): T;
  /** Jump every tracked animation to its end. */
  finishAll(): void;
}

/** HANDOFF §4.2 scene contract. `exit` may return a promise (exit animation). */
export interface Scene {
  id: string;
  steps: number;
  enter(ctx: Ctx): void;
  exit(ctx: Ctx): void | Promise<void>;
  onStep(n: number, dir: 1 | -1, ctx: Ctx): void;
  skipToEnd(ctx: Ctx): void;
  notes: string;
}

export interface SceneViewProps {
  nav: NavState;
}

export interface SceneDef extends Scene {
  title: string;
  act: 1 | 2;
  View: ComponentType<SceneViewProps>;
}

export type Screen = 'none' | 'black' | 'white';

export interface NavState {
  index: number;
  step: number;
  /** Bumps on every (re)mount of the scene layer. */
  mountKey: number;
  /** How the mounted scene should enter: play its animation, or snap to `step` (going back). */
  entry: 'forward' | 'back';
  transitioning: boolean;
  screen: Screen;
  grid: boolean;
  debug: boolean;
  timer: boolean;
  /** performance.now() of the first forward click (talk start), or null. */
  talkStart: number | null;
}

type Listener = () => void;

export class SceneManager {
  readonly scenes: SceneDef[];
  private state: NavState;
  private listeners = new Set<Listener>();
  private tracked = new Set<gsap.core.Animation>();
  private stage: Stage | null = null;
  private layer: HTMLElement | null = null;
  private ctx: Ctx | null = null;
  private origin = { x: 960, y: 540 };

  constructor(scenes: SceneDef[]) {
    this.scenes = scenes;
    this.state = {
      index: 0,
      step: 0,
      mountKey: 0,
      entry: 'forward',
      transitioning: false,
      screen: 'none',
      grid: false,
      debug: false,
      timer: false,
      talkStart: null,
    };
  }

  // --- store plumbing (useSyncExternalStore) ---
  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  getState = (): NavState => this.state;
  private set(patch: Partial<NavState>): void {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l();
  }

  get current(): SceneDef {
    const s = this.scenes[this.state.index];
    if (!s) throw new Error(`no scene at ${this.state.index}`);
    return s;
  }

  setStage(stage: Stage): void {
    this.stage = stage;
  }

  /** Called by the view after the scene layer for `mountKey` is in the DOM. */
  mounted(layer: HTMLElement): void {
    if (!this.stage) return;
    this.layer = layer;
    const ctx = this.makeCtx(layer, this.stage);
    this.ctx = ctx;
    const scene = this.current;
    clock.markScene();
    scene.enter(ctx);
    if (this.state.entry === 'back') {
      // Never play backwards: snap to the end state, short crossfade (§4.2).
      scene.skipToEnd(ctx);
      scene.onStep(this.state.step, -1, ctx);
      this.finishAll();
      gsap.fromTo(layer, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: 'none' });
    }
  }

  private makeCtx(layer: HTMLElement, stage: Stage): Ctx {
    return {
      layer,
      stage,
      calm: flags.calm,
      entry: this.state.entry,
      origin: this.origin,
      track: (anim) => {
        this.tracked.add(anim);
        return anim;
      },
      finishAll: () => this.finishAll(),
    };
  }

  private finishAll(): void {
    for (const a of [...this.tracked]) a.progress(1);
    this.tracked.clear();
  }

  private killAll(): void {
    for (const a of this.tracked) a.kill();
    this.tracked.clear();
    if (this.layer) gsap.killTweensOf(this.layer);
  }

  // --- navigation ---
  next(point?: { x: number; y: number }): void {
    Object.assign(this.origin, point ?? { x: 960, y: 540 });
    const st = this.state;
    if (st.transitioning || !this.ctx) return;
    if (st.talkStart === null) this.set({ talkStart: performance.now() });
    const scene = this.current;
    if (st.step < scene.steps) {
      const step = st.step + 1;
      this.set({ step });
      scene.onStep(step, 1, this.ctx);
      return;
    }
    if (st.index >= this.scenes.length - 1) return;
    this.finishAll();
    this.set({ transitioning: true });
    const exiting = this.ctx;
    void Promise.resolve(scene.exit(exiting)).then(() => {
      if (this.ctx !== exiting || !this.state.transitioning) return;
      this.killAll();
      this.set({
        index: this.state.index + 1,
        step: 0,
        entry: 'forward',
        transitioning: false,
        mountKey: this.state.mountKey + 1,
      });
    });
  }

  prev(): void {
    const st = this.state;
    if (!this.ctx) return;
    const scene = this.current;
    if (st.transitioning) {
      // Abort the exit animation; stay on this scene's last step.
      this.killAll();
      this.set({ transitioning: false, entry: 'back', mountKey: st.mountKey + 1 });
      return;
    }
    if (st.step > 0) {
      this.finishAll();
      const step = st.step - 1;
      this.set({ step });
      scene.onStep(step, -1, this.ctx);
      return;
    }
    if (st.index === 0) return;
    this.killAll();
    const prevScene = this.scenes[st.index - 1];
    this.set({
      index: st.index - 1,
      step: prevScene ? prevScene.steps : 0,
      entry: 'back',
      mountKey: st.mountKey + 1,
    });
  }

  /** Shift+→: finish whatever is animating, instantly. */
  skip(): void {
    if (!this.ctx) return;
    this.current.skipToEnd(this.ctx);
    this.finishAll();
  }

  restart(): void {
    this.killAll();
    this.set({ step: 0, entry: 'forward', transitioning: false, mountKey: this.state.mountKey + 1 });
  }

  goto(index: number): void {
    if (index < 0 || index >= this.scenes.length) return;
    this.killAll();
    this.set({
      index,
      step: 0,
      entry: 'forward',
      transitioning: false,
      grid: false,
      mountKey: this.state.mountKey + 1,
    });
  }

  /** Debug jump (?scene=&step=): mount a scene snapped to the end state of `step`. */
  jumpTo(index: number, step: number): void {
    const scene = this.scenes[index];
    if (!scene) return;
    this.killAll();
    this.set({
      index,
      step: Math.max(0, Math.min(scene.steps, step)),
      entry: step > 0 ? 'back' : 'forward',
      transitioning: false,
      mountKey: this.state.mountKey + 1,
    });
  }

  // --- overlays ---
  toggleScreen(s: Exclude<Screen, 'none'>): void {
    this.set({ screen: this.state.screen === s ? 'none' : s });
  }
  toggleGrid(): void {
    this.set({ grid: !this.state.grid });
  }
  toggleDebug(): void {
    this.set({ debug: !this.state.debug });
  }
  toggleTimer(): void {
    this.set({ timer: !this.state.timer });
  }
}
