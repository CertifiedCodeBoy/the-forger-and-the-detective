import { useEffect, useRef, useState } from 'react';
import { en } from '../copy/en';
import type { SceneViewProps } from '../engine/sceneManager';
import { flags } from '../fx/fx.config';
import { bins, target, toyTrainer, type ToyFrame } from './toyTrainer';
import { talkScene } from './talkScene';

const copy = en.s3c;
const beats = [0, 12, 100];
const realInk = '#585858';
const fakeInk = '#cb471e';
const detectorInk = '#204ec2';

function Chart({ frame, startFrom, showDetector }: { frame: ToyFrame; startFrom?: ToyFrame; showDetector: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const previous = useRef<ToyFrame | undefined>(startFrom);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const from = previous.current ?? frame;
    const start = performance.now();
    const left = 120;
    const right = 1050;
    const upperBase = 260;
    const xAt = (i: number) => left + i * (right - left) / (bins.length - 1);

    function draw(time: number) {
      if (!ctx) return;
      const t = flags.calm ? 1 : Math.min(1, (time - start) / 580);
      const again = 1 - (1 - t) ** 3;
      const lerp = (before: number | undefined, now: number) => (before ?? now) * (1 - again) + now * again;
      const axis = (y: number) => {
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.strokeStyle = '#c8c5bf';
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.stroke();
      };
      const label = (text: string, x: number, y: number, color = '#333') => {
        ctx.fillStyle = color;
        ctx.fillText(text, x, y);
      };
      function curve(values: number[], color: string, yAt: (value: number, index: number) => number, fillAt?: number) {
        if (!ctx) return;
        ctx.beginPath();
        values.forEach((value, i) => {
          const y = yAt(value, i);
          if (i === 0) ctx.moveTo(xAt(i), y);
          else ctx.lineTo(xAt(i), y);
        });
        ctx.strokeStyle = color;
        ctx.lineWidth = 5;
        ctx.setLineDash(color === realInk ? [11, 8] : []);
        ctx.stroke();
        if (fillAt !== undefined) {
          ctx.lineTo(right, fillAt);
          ctx.lineTo(left, fillAt);
          ctx.closePath();
          ctx.fillStyle = color + '23';
          ctx.fill();
        }
      }

      ctx.clearRect(0, 0, 1100, 520);
      ctx.font = '500 22px system-ui';
      ctx.textAlign = 'left';
      label(copy.more, left, 32);
      axis(upperBase);
      curve(target, realInk, value => upperBase - value * 235, upperBase);
      curve(frame.generated, fakeInk, (value, i) => upperBase - Math.min(0.96, lerp(from.generated[i], value)) * 235, upperBase);
      if (showDetector) {
        label(copy.detector, left, 330, detectorInk);
        axis(380);
        axis(470);
        curve(frame.detector, detectorInk, (value, i) => 470 - lerp(from.detector[i], value) * 90);
        label(copy.realScore, 0, 387, detectorInk);
        label(copy.fakeScore, 0, 476, detectorInk);
      }
      ctx.textAlign = 'center';
      for (const bin of [-4, -2, 0, 2, 4]) label(String(bin), xAt((bin + 4) * 10), showDetector ? 504 : 293);
      if (!showDetector) label(copy.numberLine, xAt(40), 354);
      if (t < 1) raf = requestAnimationFrame(draw);
      else previous.current = frame;
    }
    let raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [frame, showDetector]);
  return <canvas ref={canvas} width={1100} height={showDetector ? 520 : 380} aria-label={copy.title} />;
}

function TrainingBeat({ step, replay }: { step: number; replay: ToyFrame[] }) {
  const [trained] = useState(() => {
    const index = beats[step] ?? 0;
    const trainer = flags.toy === 'live' ? toyTrainer() : null;
    let frame = trainer?.snapshot() ?? replay[index] ?? replay[0];
    let startFrom = step === 2 ? replay[beats[1]!] : undefined;
    if (trainer) {
      for (let i = 0; i < index; i++) {
        if (step === 2 && i === beats[1]) startFrom = frame;
        frame = trainer.step();
      }
    }
    return { index, trainer, frame, startFrom };
  });
  const index = useRef(trained.index);
  const [frame, setFrame] = useState(trained.frame);
  useEffect(() => {
    let repeat = 0;
    const advance = () => {
      index.current = Math.min(index.current + 1, replay.length - 1);
      setFrame(trained.trainer?.step() ?? replay[index.current]);
    };
    function up() { window.clearInterval(repeat); repeat = 0; }
    function down(event: KeyboardEvent) {
      if (event.code !== 'Space' || event.ctrlKey || event.metaKey || event.altKey ||
        document.querySelector('.grid-overlay, .screen') || event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      if (!event.repeat && !repeat) {
        advance();
        repeat = window.setInterval(advance, 580);
      }
    }
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', up);
    return () => {
      up();
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', up);
    };
  }, [replay, trained]);
  const beat = copy.beats[step] ?? copy.beats[0];
  return <div className="toy-board">
    <div className="toy-chart">
      <div className="toy-legend"><span>{copy.target}</span><b>{copy.generated}</b></div>
      {frame && <Chart frame={frame} startFrom={trained.startFrom} showDetector={step > 0} />}
    </div>
    <article className="toy-cue" aria-live="polite"><h3>{beat.title}</h3><p>{beat.line}</p></article>
  </div>;
}

function Toy({ nav }: SceneViewProps) {
  const [replay, setReplay] = useState<ToyFrame[] | null>(flags.toy === 'live' ? [] : null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (flags.toy === 'live') return;
    const abort = new AbortController();
    void fetch(import.meta.env.BASE_URL + 'toy/trajectory.json', { signal: abort.signal })
      .then(r => { if (!r.ok) throw new Error(copy.unavailable); return r.json() as Promise<ToyFrame[]>; })
      .then(data => setReplay(data))
      .catch(() => { if (!abort.signal.aborted) setError(true); });
    return () => abort.abort();
  }, []);
  return <section className="talk toy-scene">
    <h2>{copy.title}</h2>
    {error ? <p>{copy.unavailable}</p> : replay && <TrainingBeat key={nav.step} step={nav.step} replay={replay} />}
    <p className="toy-controls">{copy.controls}</p>
  </section>;
}

export const s03c = talkScene('S3c', '1D toy GAN', Toy, 2);
