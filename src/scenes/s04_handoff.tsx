import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { en } from '../copy/en';
import type { Ctx } from '../engine/sceneManager';
import { talkScene } from './talkScene';

const floodEase = CustomEase.create('ink-flood', '.7,0,.2,1');

function showFlood(ctx: Ctx, active: boolean, immediate: boolean) {
  const flood = ctx.layer.querySelector('.handoff-flood');
  const line = flood?.querySelector('h2');
  if (!flood || !line) return;
  const origin = ctx.origin;
  const from = 'circle(0px at ' + origin.x + 'px ' + origin.y + 'px)';
  const to = 'circle(2300px at ' + origin.x + 'px ' + origin.y + 'px)';
  gsap.killTweensOf([flood, line]);
  if (immediate || ctx.calm) {
    gsap.set(flood, {clipPath: active ? to : from});
    gsap.set(line, {opacity: active ? 1 : 0});
    return;
  }
  ctx.track(gsap.fromTo(flood, {clipPath: from}, {clipPath: to, duration: 0.9, ease: floodEase}));
  ctx.track(gsap.fromTo(line, {opacity: 0}, {opacity: 1, duration: 0.3, delay: 0.6}));
}

export const s04 = {
  ...talkScene('S4', 'Handoff', () => <section className="talk handoff">
    <h2>{en.s4.line}</h2><p>{en.s4.caption}</p>
    <div className="handoff-flood act2"><h2>{en.s4.flood}</h2></div>
  </section>, 1),
  exit() {},
  onStep(step: number, dir: 1 | -1, ctx: Ctx) { showFlood(ctx, step > 0, dir === -1); },
};
