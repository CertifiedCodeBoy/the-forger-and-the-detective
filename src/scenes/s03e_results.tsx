import { results } from '../copy/results';
import type { SceneViewProps } from '../engine/sceneManager';
import { talkScene } from './talkScene';

// S3e "StyleGAN2: what they changed" (user request 2026-12-02): the three fixes, one click each,
// next to the paper's own before/after figures, then the FID result from src/copy/results.ts.

const fig = (name: string) => import.meta.env.BASE_URL + 'paper/' + name;
const on = (step: number, n: number) => (step >= n ? ' on' : '');

function Fixes({ nav }: SceneViewProps) {
  const s = nav.step;
  const [before, after] = results;
  const max = Math.max(...results.map((r) => r.value ?? 0), 1);
  return (
    <section className="talk gd sg">
      <h2>StyleGAN2: what they changed</h2>
      <div className="sg-fixes">
        <div className="sg-fixlist">
          <div className={'sg-fix gd-part' + on(s, 0)}>
            <h3>
              <b>1</b> Weight demodulation
            </h3>
            <p>Remove AdaIN. Do the rescaling inside the filter weights instead, using expected values rather than the actual image. There is nothing left to cheat, so the blobs disappear.</p>
          </div>
          <div className={'sg-fix gd-part' + on(s, 1)}>
            <h3>
              <b>2</b> No progressive growing
            </h3>
            <p>Train at full size from the start, with shortcut connections between sizes. Details now move with the face.</p>
          </div>
          <div className={'sg-fix gd-part' + on(s, 2)}>
            <h3>
              <b>3</b> Path length regularization
            </h3>
            <p>A small change in the style code must give a small, steady change in the face. The generator becomes smooth, and easier to trace an image back to.</p>
          </div>
          <div className={'sg-fid gd-part' + on(s, 3)}>
            <p>
              <b>Result:</b> image quality on faces (FID, lower is better)
            </p>
            <div className="sg-bars">
              {[before, after].map((r) =>
                r ? (
                  <div key={r.label} className="sg-bar">
                    <span>{r.label}</span>
                    <i style={{ width: ((r.value ?? 0) / max) * 100 + '%' }} />
                    <b>{r.value === null ? '—' : r.value.toFixed(2)}</b>
                  </div>
                ) : null,
              )}
            </div>
            <small>StyleGAN2 paper, Table 1 (FFHQ faces, 1024×1024)</small>
          </div>
        </div>

        <div className="sg-figs">
          <figure className={'sg-arch gd-part' + on(s, 0)}>
            <div>
              <img src={fig('sg-arch-a.png')} alt="StyleGAN layer: AdaIN blocks" />
              <svg viewBox="0 0 60 20" aria-hidden="true">
                <path d="M2 10H52M44 3l9 7-9 7" />
              </svg>
              <img src={fig('sg-arch-d.png')} alt="StyleGAN2 layer: Mod and Demod blocks" />
            </div>
            <figcaption>StyleGAN2 paper, Figure 2: AdaIN (left) becomes Mod + Demod (right)</figcaption>
          </figure>
          <figure className={'sg-after gd-part' + on(s, 0)}>
            <img src={fig('sg-droplet-after.png')} alt="A StyleGAN2 face and its internal map, with no blob" />
            <figcaption>Figure 3: after the fix, no blob in the image or inside</figcaption>
          </figure>
        </div>
      </div>

    </section>
  );
}

export const s03e = talkScene('S3e', 'StyleGAN2 fixes', Fixes, 3);
