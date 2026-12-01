import { gsap } from 'gsap';
import { en } from '../../copy/en';
import { type Ctx } from '../../engine/sceneManager';
import { talkScene } from '../talkScene';

export const s05 = {
  ...talkScene('S5', 'Paper B', () => (
    <section className="case-reveal">
      <div className="case-stage" data-case>
        <div className="case-folder">
          <div className="case-cover" data-cover aria-hidden="true"><i /><span>{en.s5.dossier}</span></div>
          <article className="case-paper" data-paper aria-label={en.s5.title}>
            <img src={import.meta.env.BASE_URL + 'paper/detector-title.png'} alt={en.s5.title} />
            <p>{en.s5.citation} · {en.s5.arxiv}</p>
          </article>
        </div>
      </div>
    </section>
  ), 0, 2),
  enter(ctx: Ctx) {
    const stage = ctx.layer.querySelector('[data-case]');
    const cover = ctx.layer.querySelector('[data-cover]');
    const paper = ctx.layer.querySelector('[data-paper]');
    if (!stage || !cover || !paper) return;
    if (ctx.calm || ctx.entry === 'back') {
      gsap.set(cover, { autoAlpha: 0 });
      gsap.set(paper, { autoAlpha: 1 });
      return;
    }
    const open = gsap.timeline();
    open.set(cover, { z: 8, rotationX: 0 });
    open.set(paper, { autoAlpha: 0, y: 24, scale: 0.88 });
    open.fromTo(
      stage,
      { x: -790, y: 150, rotationZ: -12, scale: 0.78 },
      { x: 0, y: 0, rotationZ: -3, scale: 0.82, duration: 0.85, ease: 'power3.out' },
      0,
    );
    open.to(cover, { rotationX: 150, duration: 1.02, ease: 'power2.inOut' }, 0.84);
    open.to(paper, { autoAlpha: 1, duration: 0.22 }, 1.42);
    open.to(paper, { y: 0, scale: 1, duration: 0.9, ease: 'power2.out' }, 1.44);
    open.to(stage, { rotationZ: 0, scale: 1, duration: 0.9, ease: 'power2.inOut' }, 1.44);
    open.set(cover, { visibility: 'hidden' }, 1.86);
    open.fromTo(
      paper,
      { textShadow: '-4px 0 #5b34f5, 4px 0 #fff' },
      { textShadow: 'none', duration: 0.24, ease: 'steps(3)' },
      2.1,
    );
    ctx.track(open);
  },
};
