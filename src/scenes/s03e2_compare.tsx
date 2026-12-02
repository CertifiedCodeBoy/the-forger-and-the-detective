import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { gsap } from 'gsap';
import type { SceneViewProps } from '../engine/sceneManager';
import { flags } from '../fx/fx.config';
import { talkScene } from './talkScene';

// S3e2 "Before and after" (user request 2026-12-02): a drag slider over the paper's own examples.
// Left of the line: StyleGAN (paper Figure 1, droplet circled). Right: StyleGAN2 (paper Figure 3).
// Each side is the generated image plus what the network sees inside (a feature map).
// These are different images from each model, not one image generated twice; the caption says so.
// Step 0 = faces, step 1 = horses. Each step sweeps the line once; the mouse can drag it.

const fig = (name: string) => import.meta.env.BASE_URL + 'paper/' + name;
const pairs = [
  { key: 'face', base: 'cmp-face' },
  { key: 'horse', base: 'cmp-horse' },
];

/** One panel: StyleGAN on the left of the line, StyleGAN2 on the right. */
function Panel({ base, part, pos, label }: { base: string; part: 'img' | 'map'; pos: number; label: string }) {
  return (
    <figure className="cmp-panel">
      <div className="cmp-frame">
        <img src={fig(`${base}-stylegan2-${part}.jpg`)} alt={`StyleGAN2 ${label}`} draggable={false} />
        <img
          src={fig(`${base}-stylegan-${part}.jpg`)}
          alt={`StyleGAN ${label}`}
          className="cmp-before"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
          draggable={false}
        />
        <div className="cmp-line" style={{ left: `${pos}%` }}>
          <span>
            <svg viewBox="0 0 40 20" aria-hidden="true">
              <path d="M13 4L6 10l7 6M27 4l7 6-7 6" />
            </svg>
          </span>
        </div>
        <b className="cmp-tag cmp-tag-before" style={{ opacity: pos > 22 ? 1 : 0 }}>
          StyleGAN
        </b>
        <b className="cmp-tag cmp-tag-after" style={{ opacity: pos < 78 ? 1 : 0 }}>
          StyleGAN2
        </b>
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

function Slider({ base }: { base: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(50);
  const sweep = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    if (flags.calm) return;
    const p = { v: 50 };
    const tl = gsap.timeline({ delay: 0.5, onUpdate: () => setPos(p.v) });
    tl.to(p, { v: 92, duration: 1.1, ease: 'sine.inOut' })
      .to(p, { v: 8, duration: 1.8, ease: 'sine.inOut' })
      .to(p, { v: 50, duration: 1.1, ease: 'sine.inOut' });
    sweep.current = tl;
    return () => {
      tl.kill();
    };
  }, [base]);

  // Dragging anywhere over either panel moves the shared line (relative to the panel under the pointer).
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const panel = (e.target as Element).closest('.cmp-frame') ?? box.current?.querySelector('.cmp-frame');
    const r = panel?.getBoundingClientRect();
    if (!r?.width) return;
    setPos(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)));
  };

  return (
    <div
      ref={box}
      className="cmp no-advance"
      onPointerDown={(e) => {
        sweep.current?.kill();
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
      }}
    >
      <Panel base={base} part="img" pos={pos} label="The picture" />
      <Panel base={base} part="map" pos={pos} label="Inside the network" />
    </div>
  );
}

function Compare({ nav }: SceneViewProps) {
  const pair = pairs[Math.min(nav.step, pairs.length - 1)] ?? pairs[0]!;
  return (
    <section className="talk gd cmp-slide">
      <h2>Before and after: the droplet</h2>
      <p className="gd-caption">
        Left of the line: StyleGAN. Right of the line: StyleGAN2. Inside StyleGAN there is a bright spike (circled); inside StyleGAN2 there is none.
      </p>
      <Slider key={pair.key} base={pair.base} />
      <p className="cmp-credit">
        StyleGAN2 paper: Figure 1 (StyleGAN) and Figure 3 (StyleGAN2). Different images from each model; each inner view is a feature map the paper shows for that image.
      </p>
    </section>
  );
}

export const s03e2 = talkScene('S3e2', 'Before and after', Compare, 1);
