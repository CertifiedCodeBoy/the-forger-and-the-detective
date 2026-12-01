import { gsap } from 'gsap';
import { en } from '../copy/en';
import { motion, type Ctx, type SceneViewProps } from '../engine/sceneManager';
import { talkScene } from './talkScene';

const copy = en.s3a;
const face = import.meta.env.BASE_URL + 'demo/hero_fake.png';
const flameHeights = [52, 84, 65, 110, 73, 103, 61, 89, 55];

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
          <div className="duel-flames" data-flames aria-hidden="true">
            {flameHeights.map((height, i) => <i key={i} style={{ height, animationDelay: (i % 3) * -0.13 + 's' }} />)}
          </div>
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
    const print = ctx.layer.querySelector('[data-print]');
    const flames = ctx.layer.querySelector('[data-flames]');
    if (!exhibit || !print || !flames) return;
    ctx.finishAll();

    if (dir < 0 || ctx.calm) {
      gsap.set(exhibit, { x: n > 0 ? 640 : 0 });
      gsap.set(print, { opacity: n === 2 ? 0 : 1, clipPath: 'none', filter: 'none' });
      gsap.set(flames, { opacity: 0 });
      return;
    }
    if (n === 1) {
      ctx.track(gsap.to(exhibit, { x: 640, duration: 0.6, ease: motion.ease }));
      return;
    }
    const burn = gsap.timeline();
    burn.set(print, { clipPath: 'inset(0 0 0% 0)' });
    burn.fromTo(flames, { opacity: 0, y: 0 }, { opacity: 1, duration: 0.24, ease: 'power2.out' }, 0.18);
    burn.to(print, { clipPath: 'inset(0 0 100% 0)', filter: 'grayscale(1) sepia(1) brightness(0.38)', duration: 1.05, ease: 'power1.in' }, 0.34);
    burn.to(flames, { y: -190, duration: 1.05, ease: 'power1.in' }, 0.34);
    burn.to(flames, { opacity: 0, duration: 0.27 }, 1.29);
    ctx.track(burn);
  },
};
