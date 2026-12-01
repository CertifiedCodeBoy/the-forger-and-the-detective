import { useState } from 'react';
import { gsap } from 'gsap';
import { en } from '../copy/en';
import { fadeOutLayer, motion, showStep, type SceneDef } from '../engine/sceneManager';

// S1 Paper A card (HANDOFF §4.6). Step 1: paper metadata (from the PDF, via en.paperA).
// Step 2 (the ink warp, S2) arrives at CP2; until then the next click leaves the scene.

const PAGE1 = `${import.meta.env.BASE_URL}paper/page1.png`;

function Field({ value, className }: { value: string; className: string }) {
  return (
    <p className={className} data-meta>
      {value || '—'}
      {value ? null : <span className="todo-pdf">TODO_FROM_PDF</span>}
    </p>
  );
}

function Card() {
  const [missing, setMissing] = useState(false);
  return (
    <div className="s1-card" data-card>
      {missing ? (
        <div className="missing">MISSING public/paper/page1.png</div>
      ) : (
        <img src={PAGE1} alt="" onError={() => setMissing(true)} />
      )}
    </div>
  );
}

function View() {
  const p = en.paperA;
  const venue = [p.venue, p.arxiv].filter(Boolean).join(', first on ');
  return (
    <div className="s1">
      <div className="s1-meta">
        <Field className="t" value={p.title} />
        <Field className="a" value={p.authors} />
        <Field className="v" value={`${p.affiliation}. ${venue}`} />
        <Field className="why" value={p.why} />
      </div>
      <div className="s1-card-wrap">
        <div className="s1-breathe">
          <Card />
        </div>
      </div>
    </div>
  );
}

const meta = (layer: HTMLElement) => layer.querySelectorAll('[data-meta]');

export const s01: SceneDef = {
  id: 'S1',
  title: 'Paper A',
  act: 1,
  steps: 1,
  notes: '',
  View,
  enter(ctx) {
    const card = ctx.layer.querySelector('[data-card]');
    ctx.track(gsap.fromTo(card, { opacity: 0 }, { opacity: 1, duration: motion.enter, ease: motion.ease }));
    gsap.set(meta(ctx.layer), { opacity: 0 });
  },
  exit: fadeOutLayer,
  onStep(n, dir, ctx) {
    showStep(ctx, meta(ctx.layer), n >= 1, dir);
  },
  skipToEnd(ctx) {
    ctx.finishAll();
  },
};
