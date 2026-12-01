import { useEffect, useRef, useState } from 'react';
import type GUI from 'lil-gui';
import { S2 } from '../fx/paperFlight';
import { s2Scrub } from '../scenes/s02_warp';
import { clock } from '../engine/clock';
import type { NavState, SceneManager } from '../engine/sceneManager';
import type { Stage } from '../engine/stage';
import { defaultKnobs, fx, type KnobKey } from '../fx/fx.config';

/** B / . = black, W = white (HANDOFF §4.3). */
export function ScreenOverlay({ screen }: { screen: NavState['screen'] }) {
  if (screen === 'none') return null;
  return <div className={`screen ${screen}`} />;
}

/** D: fps, scene, step, t + knob GUI with "copy JSON". */
export function DebugHud({ mgr, st, stage }: { mgr: SceneManager; st: NavState; stage: Stage | null }) {
  const [, force] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => force((n) => n + 1), 250);
    return () => window.clearInterval(id);
  }, []);

  const gui = useRef<GUI | null>(null);
  useEffect(() => {
    let disposed = false;
    void import('lil-gui').then(({ default: Gui }) => {
      if (disposed) return;
      const g = new Gui({ title: 'knobs' });
      for (const key of Object.keys(defaultKnobs) as KnobKey[]) {
        const def = defaultKnobs[key];
        const c =
          typeof def === 'boolean' ? g.add(fx, key) : g.add(fx, key, 0, Math.max(1, (def as number) * 3));
        if (key === 'lowfx') c.onChange(() => stage?.refreshPixelRatio());
      }
      g.add({ copy: () => copyText(JSON.stringify(fx, null, 2)) }, 'copy').name('copy JSON');
      // S2 master timeline scrub (HANDOFF §4.7: scrubbable in debug).
      const scrub = { t: 0 };
      g.add(scrub, 't', 0, S2.total, 0.01)
        .name('scrub S2 t')
        .onChange((v: number) => s2Scrub.tl?.pause().time(v));
      gui.current = g;
    });
    return () => {
      disposed = true;
      gui.current?.destroy();
      gui.current = null;
    };
  }, [stage]);

  const scene = mgr.scenes[st.index];
  const text = [
    `fps   ${clock.fps.toFixed(1)}`,
    `scene ${scene?.id ?? '?'} ${scene?.title ?? ''}`,
    `step  ${st.step}/${scene?.steps ?? 0}`,
    `t     ${clock.sceneTime().toFixed(2)}s`,
  ].join('\n');
  return <div className="debug-hud">{text}</div>;
}

function copyText(s: string): void {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(s).catch(() => fallbackCopy(s));
  } else fallbackCopy(s);
}

function fallbackCopy(s: string): void {
  const ta = document.createElement('textarea');
  ta.value = s;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
}

/** G: scene grid overview. Click or arrows + Enter to jump; G / Esc closes. */
export function SceneGrid({ mgr, current }: { mgr: SceneManager; current: number }) {
  const [focus, setFocusState] = useState(current);
  const focusRef = useRef(current);
  const cols = 4;
  const n = mgr.scenes.length;
  useEffect(() => {
    const setFocus = (f: number): void => {
      focusRef.current = Math.max(0, Math.min(n - 1, f));
      setFocusState(focusRef.current);
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const f = focusRef.current;
      let handled = true;
      if (e.key === 'ArrowRight') setFocus(f + 1);
      else if (e.key === 'ArrowLeft') setFocus(f - 1);
      else if (e.key === 'ArrowDown') setFocus(f + cols);
      else if (e.key === 'ArrowUp') setFocus(f - cols);
      else if (e.key === 'Enter' || e.key === ' ') mgr.goto(f);
      else if (e.key === 'Escape' || e.key === 'g' || e.key === 'G') mgr.toggleGrid();
      else handled = false;
      if (handled) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mgr, n]);
  return (
    <div className="grid-overlay">
      {mgr.scenes.map((s, i) => (
        <button
          key={s.id}
          type="button"
          className={`grid-card${i === current ? ' current' : ''}${i === focus ? ' focus' : ''}`}
          onClick={() => mgr.goto(i)}
          onMouseEnter={() => {
            focusRef.current = i;
            setFocusState(i);
          }}
        >
          <span className="mono">{s.id}</span>
          <span>{s.title}</span>
        </button>
      ))}
    </div>
  );
}
