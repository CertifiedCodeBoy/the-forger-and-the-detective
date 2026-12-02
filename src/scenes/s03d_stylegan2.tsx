import type { SceneViewProps } from '../engine/sceneManager';
import { talkScene } from './talkScene';

// Paper A in plain words (user request 2026-12-02, replaces the four StyleGAN2 cards):
// S3d "StyleGAN, the starting point" (a diagram built one click at a time) and
// S3d2 "What was wrong with it" (two problems, each with the paper's own figure).
// S3e (s03e_results.tsx) then shows what StyleGAN2 changed and the FID result.

const fig = (name: string) => import.meta.env.BASE_URL + 'paper/' + name;
const on = (step: number, n: number) => (step >= n ? ' on' : '');

function StyleGan({ nav }: SceneViewProps) {
  const s = nav.step;
  const captions = [
    'First, the random numbers z go through a mapping network and become a style code w: a tidy recipe for the face.',
    'The image grows from a small 4×4 block up to 1024×1024. At every size, the style code steers the layer (a step called AdaIN).',
    'Random noise is added at every layer for tiny details. And the network was trained small first, adding bigger layers later: progressive growing.',
  ];
  return (
    <section className="talk gd sg">
      <h2>Before StyleGAN2: StyleGAN (2019)</h2>
      <p className="gd-caption" key={s}>
        {captions[s] ?? captions[0]}
      </p>

      <div className={'sg-map gd-part' + on(s, 0)}>
        <div className="sg-pill sg-z">
          <em>z</em>
          <span>512 random numbers</span>
        </div>
        <svg className="sg-arr" viewBox="0 0 60 20" aria-hidden="true">
          <path d="M2 10H52M44 3l9 7-9 7" />
        </svg>
        <div className="sg-pill sg-mapnet">
          <b>Mapping network</b>
          <span>8 layers</span>
        </div>
        <svg className="sg-arr" viewBox="0 0 60 20" aria-hidden="true">
          <path d="M2 10H52M44 3l9 7-9 7" />
        </svg>
        <div className="sg-pill sg-w">
          <em>w</em>
          <span>style code</span>
        </div>
      </div>

      <div className={'sg-synth gd-part' + on(s, 1)}>
        <span className="sg-label">Synthesis network</span>
        <div className="sg-ladder">
          {['4×4', '8×8', '16×16', '…', '1024×1024'].map((r, i) => (
            <div key={r} className="sg-rung" style={{ height: 90 + i * 45, width: 90 + i * 45 }}>
              <span>{r}</span>
              {r !== '…' ? <i className="sg-style">w</i> : null}
              {r !== '…' && s >= 2 ? <i className="sg-noise">noise</i> : null}
            </div>
          ))}
          <img src={import.meta.env.BASE_URL + 'demo/hero_fake.png'} alt="" className="sg-out" />
        </div>
      </div>

      <p className={'sg-prog gd-part' + on(s, 2)}>
        <b>Progressive growing:</b> train at 4×4 first, then add 8×8, then 16×16… up to full size.
      </p>
      <p className={'sg-keep gd-part' + on(s, 2)}>StyleGAN2 keeps all of this. It fixes two flaws.</p>
    </section>
  );
}

function Problems({ nav }: SceneViewProps) {
  const s = nav.step;
  return (
    <section className="talk gd sg">
      <h2>What was wrong with it</h2>
      <p className="gd-caption">The faces were impressive, but people spotted two recurring flaws.</p>
      <div className="sg-problems">
        <article className={'sg-problem gd-part' + on(s, 0)}>
          <h3>
            <b>1</b> Water-droplet blobs
          </h3>
          <figure>
            <img src={fig('sg-droplet-before.png')} alt="A StyleGAN face with a small blob circled in the hair, and the network's internal map where the blob is a strong dark spot" />
            <figcaption>StyleGAN2 paper, Figure 1: the image and what the network sees inside</figcaption>
          </figure>
          <p>
            <b>Why:</b> AdaIN rescales each internal feature map on its own. The network learned to cheat by planting one very strong spot, which skews that rescaling the way it wants. The spot shows up as a blob.
          </p>
        </article>
        <article className={'sg-problem gd-part' + on(s, 1)}>
          <h3>
            <b>2</b> Teeth that don’t turn with the face
          </h3>
          <figure>
            <img src={fig('stylegan-phase.png')} alt="Three views of one generated face turning; the blue line shows the teeth staying in the same screen position" />
            <figcaption>StyleGAN2 paper, Figure 6: the face turns, the teeth stay put</figcaption>
          </figure>
          <p>
            <b>Why:</b> progressive growing. Each small size was trained as a finished picture for a while, so fine details got stuck to fixed pixel positions.
          </p>
        </article>
      </div>
    </section>
  );
}

export const s03d = talkScene('S3d', 'StyleGAN', StyleGan, 2);
export const s03d2 = talkScene('S3d2', 'What was wrong', Problems, 1);
