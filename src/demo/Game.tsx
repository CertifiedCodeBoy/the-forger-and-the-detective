import { useCallback, useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import type { Sample } from './schema';
import { sampleUrl } from './store';
import { classify } from './tile';

// H: "Real or fake?" (user request 2026-12-02, replaces the 8 s vote). No timer: a start card,
// one face at a time with zoom, then everything is revealed together at the end.

type Label = Sample['label'];
export interface Score { room: number; detector: number }

interface View { z: number; x: number; y: number }
const fit: View = { z: 1, x: 0, y: 0 };
const maxZoom = 5;
const clickZoom = 3;
const stampTime = 550;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** x/y are the image offset as a fraction of the frame; the image must always cover the frame. */
const bounded = (z: number, x: number, y: number): View => ({ z, x: clamp(x, 1 - z, 0), y: clamp(y, 1 - z, 0) });
const toggled = (v: View): View => v.z > 1 ? fit : bounded(clickZoom, (1 - clickZoom) / 2, (1 - clickZoom) / 2);
const word = (label: Label) => label === 'fake' ? 'Fake' : 'Real';

function Zoom({ src, view, onView }: { src: string; view: View; onView: (next: View) => void }) {
  const drag = useRef<{ x: number; y: number; view: View; moved: boolean } | null>(null);
  const point = (e: PointerEvent | WheelEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, w: r.width, h: r.height };
  };
  return (
    <div
      className={'gm-zoom' + (view.z > 1 ? ' in' : '')}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY, view, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) d.moved = true;
        if (!d.moved || d.view.z === 1) return;
        const p = point(e);
        onView(bounded(d.view.z, d.view.x + (e.clientX - d.x) / p.w, d.view.y + (e.clientY - d.y) / p.h));
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d || d.moved) return;
        const p = point(e);
        onView(view.z > 1 ? fit : bounded(clickZoom, 0.5 - p.x * clickZoom, 0.5 - p.y * clickZoom));
      }}
      onWheel={(e) => {
        const p = point(e);
        const z = clamp(view.z * (e.deltaY < 0 ? 1.25 : 0.8), 1, maxZoom);
        onView(bounded(z, p.x - ((p.x - view.x) / view.z) * z, p.y - ((p.y - view.y) / view.z) * z));
      }}
    >
      <img src={src} alt="" draggable={false} style={{ transform: `translate(${view.x * 100}%, ${view.y * 100}%) scale(${view.z})` }} />
      {view.z > 1 && <span className="gm-zoom-level">{view.z.toFixed(1)}×</span>}
    </div>
  );
}

export function Game({ images, detector, detectorName, inactive, onFinish, onClose }: {
  images: Sample[]; detector: string; detectorName: string; inactive: boolean;
  onFinish: (score: Score) => void; onClose: () => void;
}) {
  const total = images.length;
  /** -1 = start card, 0…total-1 = a face, total = results. */
  const [index, setIndex] = useState(-1);
  const [answers, setAnswers] = useState<(Label | undefined)[]>([]);
  const [stamp, setStamp] = useState<Label | null>(null);
  const [view, setView] = useState<View>(fit);
  const [inspect, setInspect] = useState<number | null>(null);
  const sample = images[index];
  const done = index >= total;

  const verdict = (s: Sample): Label => classify(s.scores[detector] ?? 0.5);
  const room = images.filter((s, i) => answers[i] === s.label).length;
  const machine = images.filter((s) => verdict(s) === s.label).length;

  const go = useCallback((next: number) => {
    setStamp(null);
    setView(fit);
    setIndex(next);
  }, []);

  const choose = useCallback((label: Label) => {
    if (index < 0 || index >= total || stamp) return;
    setAnswers((prev) => { const next = [...prev]; next[index] = label; return next; });
    setView(fit);
    setStamp(label);
  }, [index, stamp, total]);

  useEffect(() => {
    if (!stamp) return;
    const timeout = window.setTimeout(() => go(index + 1), stampTime);
    return () => window.clearTimeout(timeout);
  }, [stamp, index, go]);

  useEffect(() => {
    if (done) onFinish({ room, detector: machine });
  }, [done, room, machine, onFinish]);

  // Capture phase: while the game is open these keys must not move slides, restart the talk (R),
  // toggle fullscreen (F) or drive the dashboard behind it.
  useEffect(() => {
    if (inactive) return;
    const keys = ['r', 'f', 'z', 'h', 'g', '1', '2', '3', '4', ' ', 'enter', 'escape', 'arrowleft', 'arrowright', 'pageup', 'pagedown', 'backspace'];
    const listener = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey || e.altKey || !keys.includes(key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      const forward = key === 'arrowright' || key === 'pagedown' || key === ' ' || key === 'enter';
      const back = key === 'arrowleft' || key === 'pageup' || key === 'backspace';
      if (key === 'h') onClose();
      else if (key === 'escape') {
        if (view.z > 1) setView(fit);
        else if (inspect !== null) setInspect(null);
        else onClose();
      } else if (key === 'z') setView(toggled);
      else if (key === 'r') choose('real');
      else if (key === 'f') choose('fake');
      else if (forward) {
        if (index < 0) go(0);
        else if (!done && !stamp && answers[index]) go(index + 1);
      } else if (back && !done && index > 0) go(index - 1);
    };
    window.addEventListener('keydown', listener, true);
    return () => window.removeEventListener('keydown', listener, true);
  }, [answers, choose, done, go, inactive, index, inspect, onClose, stamp, view.z]);

  const again = () => { setAnswers([]); setInspect(null); go(0); };
  const inspected = inspect === null ? undefined : images[inspect];

  return (
    <section className="gm" aria-label="Real or fake game">
      <header className="gm-top">
        <h2>Real or fake?</h2>
        <button type="button" className="gm-small" onClick={onClose}>Back to demo</button>
      </header>

      {index < 0 && <div className="gm-start">
        <p className="gm-big">{total} faces.<br />Some never existed.</p>
        <p className="gm-lead">Shout real or fake. Zoom in and take your time.<br />The answers come at the end, next to the detector’s.</p>
        <button type="button" className="gm-go" onClick={() => go(0)}>Start <kbd>→</kbd></button>
      </div>}

      {sample && <>
        <div className="gm-count">
          <b>{index + 1}</b><span>of {total}</span>
          <p>Click the face to zoom in.<br />Scroll to zoom more, drag to move.</p>
        </div>
        <div className="gm-deck">
          {total - index > 2 && <i />}
          {total - index > 1 && <i />}
          <div className="gm-card" key={sample.id}>
            <Zoom src={sampleUrl(sample.src)} view={view} onView={setView} />
            {stamp && <strong className={'gm-stamp ' + stamp}>{word(stamp)}</strong>}
          </div>
        </div>
        <div className="gm-choices">
          {(['real', 'fake'] as const).map((label) =>
            <button key={label} type="button" className={'gm-choice ' + label} aria-pressed={answers[index] === label} onClick={() => choose(label)}>
              {word(label)}<kbd>{label === 'real' ? 'R' : 'F'}</kbd>
            </button>)}
        </div>
        <ol className="gm-pips">
          {images.map((s, i) =>
            <li key={s.id} className={i === index ? 'now' : answers[i] ?? ''}>{answers[i] ? word(answers[i]) : i + 1}</li>)}
        </ol>
      </>}

      {done && <div className="gm-results">
        <div className="gm-final" role="status">
          <p className="gm-winner">{room > machine ? 'The room wins' : room < machine ? 'The detector wins' : 'It’s a draw'}</p>
          <p className="gm-scores">
            <span>Room</span><b>{room}</b>
            <em>out of {total}</em>
            <b>{machine}</b><span>Detector</span>
          </p>
        </div>
        <ol className="gm-cards">
          {images.map((s, i) => {
            const mine = answers[i];
            const theirs = verdict(s);
            return <li key={s.id} style={{ animationDelay: i * 0.4 + 's' }}>
              <button type="button" aria-label={'Look again at face ' + (i + 1)} onClick={() => { setView(fit); setInspect(i); }}>
                <img src={sampleUrl(s.src)} alt="" draggable={false} />
                <strong className={s.label}>{word(s.label)}</strong>
                <span className={mine === s.label ? 'right' : 'wrong'}>{mine === s.label ? '✓' : '✗'} Room: {mine ?? 'no answer'}</span>
                <span className={theirs === s.label ? 'right' : 'wrong'}>{theirs === s.label ? '✓' : '✗'} Detector: {theirs}</span>
              </button>
            </li>;
          })}
        </ol>
        <footer>
          <p>Detector: {detectorName}. Click a face to look again.</p>
          <button type="button" className="gm-small" onClick={again}>Play again</button>
        </footer>
      </div>}

      {inspected && <div className="gm-light">
        <div className="gm-card"><Zoom src={sampleUrl(inspected.src)} view={view} onView={setView} /></div>
        <div className="gm-light-info">
          <strong className={inspected.label}>{word(inspected.label)}</strong>
          <p>Detector’s fake score: {(inspected.scores[detector] ?? 0.5).toFixed(2)}</p>
          <button type="button" className="gm-small" onClick={() => { setView(fit); setInspect(null); }}>Close</button>
        </div>
      </div>}
    </section>
  );
}
