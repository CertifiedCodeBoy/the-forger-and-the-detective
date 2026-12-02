import { useEffect, useState } from 'react';
import type { SceneViewProps } from '../engine/sceneManager';
import { flags } from '../fx/fx.config';
import { talkScene } from './talkScene';

// Plain-language GAN primer between the title and Paper A (requested by the user, 2026-12-02).
// G1 the GAN diagram, G2 the training loop, G3 the minimax game (s03b_game.tsx), G4 what kind of model.

const face = import.meta.env.BASE_URL + 'demo/hero_fake.png';

const captions = [
  'The generator turns random numbers (noise) into a fake image.',
  'The discriminator is shown real images and the generator’s fakes, without being told which is which.',
  'It answers with one number: how likely the image is to be real.',
  'Both learn from that answer. D gets better at catching fakes; G gets better at fooling D.',
];

/** A small grid of random greys that reshuffles: "random numbers". */
function Noise() {
  const n = 7;
  const make = () => Array.from({ length: n * n }, () => Math.round(40 + Math.random() * 200));
  const [cells, setCells] = useState(make);
  useEffect(() => {
    if (flags.calm) return;
    const id = window.setInterval(() => setCells(make()), 220);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="gd-noise">
      {cells.map((v, i) => (
        <i key={i} style={{ background: `rgb(${v},${v},${v})` }} />
      ))}
    </div>
  );
}

function Person() {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <circle cx="30" cy="22" r="11" />
      <path d="M8 58c2-14 11-21 22-21s20 7 22 21z" />
    </svg>
  );
}

const on = (step: number, n: number) => (step >= n ? ' on' : '');

function Diagram({ nav }: SceneViewProps) {
  const s = nav.step;
  return (
    <section className="talk gd">
      <h2>How a GAN works</h2>
      <p className="gd-caption" key={s}>
        {captions[s] ?? captions[0]}
      </p>

      <svg className="gd-arrows" viewBox="0 0 1920 1080" aria-hidden="true">
        <defs>
          <marker id="gd-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="context-stroke" />
          </marker>
        </defs>
        <g className={'gd-part' + on(s, 0)}>
          <line x1="398" y1="640" x2="500" y2="640" className="gd-a" />
          <line x1="738" y1="640" x2="840" y2="640" className="gd-a gd-a-fake" />
        </g>
        <g className={'gd-part' + on(s, 1)}>
          <line x1="1078" y1="640" x2="1180" y2="640" className="gd-a gd-a-fake" />
          <line x1="1074" y1="470" x2="1262" y2="556" className="gd-a gd-a-real" />
        </g>
        <g className={'gd-part' + on(s, 2)}>
          <line x1="1418" y1="640" x2="1520" y2="640" className="gd-a" />
        </g>
        <g className={'gd-part' + on(s, 3)}>
          <path d="M1300 790 C1300 905, 620 905, 620 792" className="gd-a gd-a-loop" />
          <text x="960" y="935" className="gd-loop-label">
            D’s answer is G’s feedback
          </text>
        </g>
      </svg>

      <div className={'gd-node gd-z gd-part' + on(s, 0)} style={{ left: 170 }}>
        <div className="gd-box">
          <em>z</em>
          <Noise />
        </div>
        <span>Random noise</span>
      </div>
      <div className={'gd-node gd-g gd-part' + on(s, 0)} style={{ left: 510 }}>
        <div className="gd-box gd-letter">G</div>
        <span>Generator</span>
      </div>
      <div className={'gd-node gd-gz gd-part' + on(s, 0)} style={{ left: 850 }}>
        <div className="gd-box">
          <em>G(z)</em>
          <img src={face} alt="" />
        </div>
        <span>Fake image</span>
      </div>

      <div className={'gd-node gd-x gd-part' + on(s, 1)} style={{ left: 850, top: 320 }}>
        <span>Real images</span>
        <div className="gd-box">
          <em>x</em>
          <div className="gd-stack">
            <Person />
            <Person />
            <Person />
          </div>
        </div>
      </div>
      <div className={'gd-node gd-d gd-part' + on(s, 1)} style={{ left: 1190 }}>
        <div className="gd-box gd-letter">D</div>
        <span>Discriminator</span>
      </div>

      <div className={'gd-node gd-dx gd-part' + on(s, 2)} style={{ left: 1530 }}>
        <div className="gd-box">
          <em>D(x)</em>
          <div className="gd-prob">
            <div className="gd-track">
              <b />
            </div>
            <small>
              <span>0 fake</span>
              <span>1 real</span>
            </small>
          </div>
        </div>
        <span>Probability it’s real</span>
      </div>
    </section>
  );
}

/** A small labelled box used in the training-loop panels. */
function Chip({ kind, sym, label, frozen }: { kind: 'z' | 'g' | 'x' | 'd'; sym: string; label: string; frozen?: boolean }) {
  return (
    <div className={`gl-chip gl-${kind}${frozen ? ' frozen' : ''}`}>
      <em>{sym}</em>
      <span>{label}</span>
      {frozen ? <small>frozen</small> : null}
    </div>
  );
}
const Arrow = () => (
  <svg className="gl-arrow" viewBox="0 0 60 20" aria-hidden="true">
    <path d="M2 10H52M44 3l9 7-9 7" />
  </svg>
);

function Loop({ nav }: SceneViewProps) {
  const s = nav.step;
  return (
    <section className="talk gl">
      <h2>Training: they take turns</h2>
      <p className="gd-caption">One round = one small batch of images. Training repeats the round thousands of times.</p>
      <div className="gl-panels">
        <article className={'gl-panel gd-part' + on(s, 0)}>
          <h3>
            <b>1</b> D’s turn: learn to catch
          </h3>
          <div className="gl-row">
            <Chip kind="x" sym="x" label="Real image" />
            <Arrow />
            <Chip kind="d" sym="D" label="Discriminator" />
            <Arrow />
            <span className="gl-target real">target 1</span>
          </div>
          <div className="gl-row">
            <Chip kind="g" sym="G(z)" label="Fake image" frozen />
            <Arrow />
            <Chip kind="d" sym="D" label="Discriminator" />
            <Arrow />
            <span className="gl-target fake">target 0</span>
          </div>
          <p>G stays frozen. Only D’s weights change, so its answers move toward the targets.</p>
        </article>
        <article className={'gl-panel gd-part' + on(s, 1)}>
          <h3>
            <b>2</b> G’s turn: learn to fool
          </h3>
          <div className="gl-row">
            <Chip kind="z" sym="z" label="Noise" />
            <Arrow />
            <Chip kind="g" sym="G" label="Generator" />
            <Arrow />
            <Chip kind="d" sym="D" label="Discriminator" frozen />
            <Arrow />
            <span className="gl-target real">want 1</span>
          </div>
          <p>D stays frozen. Only G’s weights change, so D scores its next fakes closer to “real”. The feedback travels back through D into G.</p>
        </article>
      </div>
      <p className={'gl-repeat gd-part' + on(s, 2)}>
        <svg viewBox="0 0 60 40" aria-hidden="true">
          <path d="M50 8a20 14 0 1 0 2 22M52 30l1-11M52 30l-10-3" />
        </svg>
        Repeat: a sharper D forces a better G, and a better G forces a sharper D.
      </p>
    </section>
  );
}

const facts = [
  { term: 'A generative model', line: 'It learns to make new examples that look like its training data. A classifier only sorts examples.' },
  { term: 'Unsupervised', line: 'The training images need no labels. It only needs a pile of real examples, like photos of faces.' },
  { term: 'Two networks, opposite goals', line: 'Generator and discriminator, usually CNNs for images. One’s gain is the other’s loss: a two-player game.' },
  { term: 'Labels it makes itself', line: 'Inside, D trains like an ordinary real-or-fake classifier. The labels are free: real = 1, generated = 0.' },
  { term: 'Trained in turns', line: 'Update D on a batch, then update G to fool the new D. Repeat many thousands of times.' },
  { term: 'Then the detective goes', line: 'After training, only G is kept to make images. D is usually thrown away, so the real world needs its own detectors.' },
];

function Kind() {
  return (
    <section className="talk gk">
      <h2>What kind of model is a GAN?</h2>
      <p className="gk-sub">Introduced in 2014. StyleGAN2, our first paper, is one.</p>
      <dl className="gk-facts">
        {facts.map((f, i) => (
          <div key={f.term} style={{ animationDelay: `${120 + i * 70}ms` }}>
            <dt>{f.term}</dt>
            <dd>{f.line}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export const g1 = talkScene('G1', 'How a GAN works', Diagram, 3);
export const g2 = talkScene('G2', 'Training loop', Loop, 2);
export const g4 = talkScene('G4', 'What kind of model', Kind, 0);
