import { gsap } from 'gsap';
import { en } from '../copy/en';
import { motion, type Ctx, type SceneViewProps } from '../engine/sceneManager';
import { BURN_SECONDS, burnCanvasSize, drawPrintBurn, prepareBurn } from '../fx/printBurn';
import { talkScene } from './talkScene';

const copy = en.s3a;
const face = import.meta.env.BASE_URL + 'demo/hero_fake.png';

function Duel({ nav }: SceneViewProps) {
  const judged = nav.step === 2;
  return (
    <section className="talk duel" data-duel-step={nav.step}>
      <h2>{copy.title}</h2>
      <div className="duel-board">
        <div className="duel-role duel-generator"><strong>{copy.generator}</strong>{nav.step >= 1 && <p>{copy.goal}</p>}</div>
        <div className="duel-role duel-judge"><strong>{copy.discriminator}</strong>{judged && <p>{copy.answer}</p>}</div>
        <div className="duel-transfer" aria-hidden="true" />
        <div className="duel-exhibit" data-exhibit>
          <figure className="duel-print" data-print>
            <img src={face} alt={copy.generated} />
            <figcaption>G(z)</figcaption>
          </figure>
          <canvas className="duel-burn" data-flames width={burnCanvasSize.width} height={burnCanvasSize.height} aria-hidden="true" />
          {judged && <span className="duel-stamp" data-stamp>{copy.stamp}</span>}
        </div>
        {judged && <div className="duel-feedback"><span aria-hidden="true">←</span>{copy.feedback}</div>}
      </div>
    </section>
  );
}

export const s03a = {
  ...talkScene('S3a', 'Forger vs Detective', Duel, 2),
  onStep(n: number, dir: 1 | -1, ctx: Ctx) {
    const exhibit = ctx.layer.querySelector('[data-exhibit]');
    const print = ctx.layer.querySelector<HTMLElement>('[data-print]');
    const flames = ctx.layer.querySelector<HTMLCanvasElement>('[data-flames]');
    if (!exhibit || !print || !flames) return;
    ctx.finishAll();

    if (dir < 0 || ctx.calm) {
      gsap.set(exhibit, { x: n > 0 ? 640 : 0 });
      drawPrintBurn(print, flames, n === 2 ? 1 : 0, 0);
      if (n === 1) setTimeout(() => prepareBurn(print, flames), 0);
      return;
    }
    if (n === 1) {
      ctx.track(gsap.to(exhibit, { x: 640, duration: 0.6, ease: motion.ease, onComplete: () => prepareBurn(print, flames) }));
      return;
    }
    prepareBurn(print, flames);
    const burn = { progress: 0 };
    ctx.track(gsap.to(burn, {
      progress: 1, delay: 0.2, duration: BURN_SECONDS, ease: 'none', // pacing lives in printBurn.ts
      onUpdate: () => drawPrintBurn(print, flames, burn.progress, performance.now() / 1000),
    }));
  },
};
