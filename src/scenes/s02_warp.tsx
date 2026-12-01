import { gsap } from 'gsap';
import { en } from '../copy/en';
import { motion, type Ctx, type SceneDef } from '../engine/sceneManager';
import { flags } from '../fx/fx.config';
import { calmCrossfade, currentFlight, loadFlight, S2, type PaperFlight } from '../fx/paperFlight';

// S2 the hook (HANDOFF §4.7 + §4.7a, ADDENDUM_01 §C6). Starts on S1's last frame (306), so the click
// shows no jump. One master timeline: glyph peel + ambient tunnel + fiber macro (306→392), then a quick
// pull-back to the flat blank sheet, pencil noise, face resolve, then the DOM polaroid.
// The next click slides the polaroid to the left third at scale .55 and S3a takes over.

const HERO = `${import.meta.env.BASE_URL}demo/hero_fake.png`;
const VIDEO = `${import.meta.env.BASE_URL}video/warp.webm`;

/** Where S3a expects the polaroid (design px, centre) after the exit slide. */
export const POLAROID_REST = { cx: 1920 / 6, cy: 540, scale: 0.55 };

/** Debug scrubbing (D panel): the live master timeline. */
export const s2Scrub: { tl: gsap.core.Timeline | null } = { tl: null };

function View() {
  return (
    <div className="s2">
      {flags.warp === 'video' ? (
        <>
          <video className="s2-video" src={VIDEO} muted playsInline preload="auto" data-video />
          <div className="s2-grain" />
        </>
      ) : null}
      {en.s2.cues.map((cue, i) => (
        <aside key={cue.title} className={'resolve-cue resolve-cue-' + i} data-resolve-cue>
          <h2>{cue.title}</h2>
          <p>{cue.line}</p>
        </aside>
      ))}
      <figure className="polaroid" data-polaroid>
        <img src={HERO} alt="" />
        <figcaption data-caption />
      </figure>
    </div>
  );
}

const q = <T extends Element>(ctx: Ctx, sel: string) => ctx.layer.querySelector<T>(sel);

/** Pin the polaroid's photo exactly over the GL face (design px). */
function placePolaroid(ctx: Ctx, f: PaperFlight): void {
  const el = q<HTMLElement>(ctx, '[data-polaroid]');
  const img = el?.querySelector<HTMLElement>('img');
  if (!el || !img) return;
  const r = f.faceRect();
  el.style.left = `${r.x}px`;
  el.style.top = `${r.y}px`;
  el.style.width = `${r.w}px`;
  img.style.width = `${r.w}px`;
  img.style.height = `${r.h}px`;
}

/** Frame + tilt + caption typing (t = 11.0–11.6). */
function polaroidIn(ctx: Ctx): gsap.core.Timeline {
  const el = q<HTMLElement>(ctx, '[data-polaroid]');
  const cap = q<HTMLElement>(ctx, '[data-caption]');
  const text = en.s2.caption;
  const typed = { n: 0 };
  const tl = gsap.timeline();
  tl.fromTo(el, { opacity: 0, rotation: 0 }, { opacity: 1, rotation: 1.5, duration: S2.polaroidDur, ease: motion.ease });
  tl.fromTo(
    typed,
    { n: 0 },
    {
      n: text.length,
      duration: S2.polaroidDur,
      ease: 'none',
      onUpdate: () => {
        if (cap) cap.textContent = text.slice(0, Math.round(typed.n));
      },
    },
    0,
  );
  tl.fromTo(ctx.layer.querySelectorAll('[data-resolve-cue]'), { opacity: 0 }, {
    opacity: 1, duration: S2.polaroidDur, ease: motion.ease,
  }, 0);
  tl.call(() => currentFlight()?.setFaceVisible(false));
  return tl;
}

/** ?record=1: capture the realtime canvas while the timeline runs; download the fallback .webm. */
function startRecording(ctx: Ctx): ((download?: boolean) => void) | null {
  const canvas = ctx.stage.renderer.domElement;
  if (typeof MediaRecorder === 'undefined') return null;
  const type = ['video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) return null;
  const stream = canvas.captureStream(60);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 16e6 });
  let save = true;
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  rec.onstop = () => {
    stream.getTracks().forEach(track => track.stop());
    if (!save || !chunks.length) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
    a.download = 'warp.webm';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  rec.start();
  return (download = true) => {
    if (rec.state !== 'recording') return;
    save = download;
    rec.stop();
  };
}

function realtime(ctx: Ctx, f: PaperFlight): void {
  f.setVisible(true);
  f.setFaceVisible(true);
  const prog = { t: 0 };
  const apply = () => f.setS2(prog.t);
  apply();
  const tl = gsap.timeline();
  s2Scrub.tl = tl;
  if (ctx.calm) {
    calmCrossfade(ctx.stage, ctx.layer, () => {
      prog.t = S2.polaroidAt;
      apply();
    });
    tl.call(() => placePolaroid(ctx, f)).add(polaroidIn(ctx), 0.6);
    ctx.track(tl);
    return;
  }
  const stop = flags.record && ctx.entry === 'forward' ? startRecording(ctx) : null;
  if (stop) tl.eventCallback('onInterrupt', () => stop(false));
  tl.to(prog, { t: S2.polaroidAt, duration: S2.polaroidAt, ease: 'none', onUpdate: apply });
  tl.call(() => {
    stop?.();
    placePolaroid(ctx, f);
  });
  tl.add(polaroidIn(ctx));
  ctx.track(tl);
  const j = flags.jump;
  if (j.scene === 'S2' && j.t !== null && ctx.entry === 'forward') {
    tl.time(j.t);
    if (j.hold) tl.pause();
  }
}

/** ?warp=video: the pre-rendered fallback; on any error, fall back to realtime. */
function video(ctx: Ctx, f: PaperFlight): void {
  const v = q<HTMLVideoElement>(ctx, '[data-video]');
  let fell = false;
  const fallback = () => {
    if (fell || !ctx.layer.isConnected) return;
    fell = true;
    console.warn(`[S2] ${VIDEO} unavailable, using realtime`);
    v?.remove();
    ctx.layer.querySelector('.s2-grain')?.remove();
    realtime(ctx, f);
  };
  if (!v) return fallback();
  f.setVisible(false);
  f.setS2(S2.polaroidAt); // camera at the end pose: faceRect() matches the video's last frame
  v.addEventListener('error', fallback);
  v.addEventListener('ended', () => {
    placePolaroid(ctx, f);
    ctx.track(polaroidIn(ctx));
  });
  v.play().catch(fallback);
}

export const s02: SceneDef = {
  id: 'S2',
  title: 'Paper becomes a face',
  act: 1,
  steps: 0,
  notes: '',
  View,
  enter(ctx) {
    gsap.set(ctx.stage.renderer.domElement, { opacity: 1 });
    const run = (f: PaperFlight) => {
      if (!ctx.layer.isConnected) return;
      if (flags.warp === 'video' && ctx.entry === 'forward') video(ctx, f);
      else {
        realtime(ctx, f);
        if (ctx.entry === 'back') ctx.finishAll();
      }
    };
    const f = currentFlight();
    if (f) run(f);
    else void loadFlight(ctx.stage).then(run, () => undefined);
  },
  exit(ctx) {
    const el = q<HTMLElement>(ctx, '[data-polaroid]');
    const canvas = ctx.stage.renderer.domElement;
    return new Promise((resolve) => {
      if (!el) return resolve();
      const cx = el.offsetLeft + el.offsetWidth / 2;
      const cy = el.offsetTop + el.offsetHeight / 2;
      const tl = gsap.timeline({ onComplete: resolve });
      tl.to(el, {
        x: POLAROID_REST.cx - cx,
        y: POLAROID_REST.cy - cy,
        scale: POLAROID_REST.scale,
        duration: 0.6,
        ease: motion.ease,
      });
      tl.to([canvas, q(ctx, '[data-video]'), ...ctx.layer.querySelectorAll('[data-resolve-cue]')].filter(Boolean), { opacity: 0, duration: 0.4, ease: motion.ease }, 0);
      ctx.track(tl);
    });
  },
  onStep() {
    /* no steps: the next click is the exit slide */
  },
  skipToEnd(ctx) {
    const v = q<HTMLVideoElement>(ctx, '[data-video]');
    if (v && Number.isFinite(v.duration)) v.currentTime = v.duration;
    ctx.finishAll();
  },
};
