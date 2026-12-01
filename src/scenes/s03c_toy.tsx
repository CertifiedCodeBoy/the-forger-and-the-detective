import { useEffect, useRef, useState } from 'react';
import { flags } from '../fx/fx.config';
import { bins, target, toyTrainer, type ToyFrame } from './toyTrainer';
import { talkScene } from './talkScene';

function Toy() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const trainer = useRef<ReturnType<typeof toyTrainer> | null>(null);
  const previous = useRef<ToyFrame | null>(null);
  const [replay, setReplay] = useState<ToyFrame[]>([]);
  const [frame, setFrame] = useState<ToyFrame | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (flags.toy === 'live') {
      trainer.current = toyTrainer();
      setFrame(trainer.current.snapshot());
      return;
    }
    const abort = new AbortController();
    void fetch(import.meta.env.BASE_URL + 'toy/trajectory.json', {signal: abort.signal})
      .then(r => { if (!r.ok) throw new Error('Replay unavailable'); return r.json() as Promise<ToyFrame[]>; })
      .then(data => { setReplay(data); setFrame(data[0] ?? null); })
      .catch(() => { if (!abort.signal.aborted) setError(true); });
    return () => abort.abort();
  }, []);
  useEffect(() => {
    if (!trainer.current && !replay.length) return;
    let index = 0;
    let repeat = 0;
    const advance = () => setFrame(trainer.current?.step() ?? replay[Math.min(++index, replay.length - 1)] ?? null);
    function up() { window.clearInterval(repeat); repeat = 0; }
    function down(event: KeyboardEvent) {
      if (event.code !== 'Space' || event.ctrlKey || event.metaKey || event.altKey ||
        document.querySelector('.grid-overlay, .screen') || event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      if (!event.repeat && !repeat) {
        advance();
        repeat = window.setInterval(advance, 600);
      }
    }
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', up);
    return () => { up(); window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up); window.removeEventListener('blur', up); };
  }, [replay]);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !frame) return;
    const from = previous.current ?? frame;
    const start = performance.now();
    let raf = 0;
    const draw = (time: number) => {
      const mix = flags.calm ? 1 : Math.min(1, (time - start) / 600);
      function curve(values: number[], initial: number[], color: string, dashed = false) {
        ctx!.beginPath();
        ctx!.strokeStyle = color;
        ctx!.lineWidth = 4;
        ctx!.setLineDash(dashed ? [12, 8] : []);
        values.forEach((y, i) => ctx!.lineTo(50 + i * 12.5, 382 - Math.min(1.25, (initial[i] ?? y) * (1 - mix) + y * mix) * 270));
        ctx!.stroke();
      }
      ctx.clearRect(0, 0, 1100, 520);
      curve(target, target, '#777', true);
      curve(frame.generated, from.generated, '#e4572e');
      curve(frame.detector, from.detector, '#1f4fd8');
      ctx.font = '22px Inter';
      ctx.fillStyle = '#121212';
      ctx.fillText('z: latent samples', 50, 493);
      ctx.fillText('x: generated samples', 50, 424);
      const area = frame.generated.reduce((sum, y) => sum + y, 0);
      for (const [i, percentile] of [0.08, 0.21, 0.36, 0.5, 0.64, 0.79, 0.92].entries()) {
        let sum = 0;
        const bin = frame.generated.findIndex(y => (sum += y) >= area * percentile);
        const x = 50 + Math.max(0, bin) * 12.5;
        const z = 270 + i * 100;
        ctx.strokeStyle = '#e4572e';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(z, 475); ctx.lineTo(x, 435); ctx.lineTo(x - 6, 445); ctx.moveTo(x, 435); ctx.lineTo(x + 9, 442); ctx.stroke();
      }
      if (mix < 1) raf = requestAnimationFrame(draw);
      else previous.current = frame;
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [frame]);
  return <section className="talk"><h2>A GAN in one dimension</h2>
    <p className="toy-legend">Target <b>Generator</b> <strong>Discriminator</strong></p>
    <canvas ref={canvas} width={1100} height={520} aria-label={'Target, generator and discriminator curves on ' + bins.length + ' positions'} />
    <p>{error ? 'Training replay unavailable.' : 'Space to train one batch. Hold to keep training. Right arrow to continue.'}</p>
  </section>;
}

export const s03c = talkScene('S3c', '1D toy GAN', Toy);
