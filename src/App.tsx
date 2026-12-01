import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { SceneManager } from './engine/sceneManager';
import { Stage } from './engine/stage';
import { clock } from './engine/clock';
import { bindCursorHide, bindKeys, toggleFullscreen } from './engine/keys';
import { flags } from './fx/fx.config';
import { Letterbox } from './ui/Letterbox';
import { DebugHud, SceneGrid, ScreenOverlay } from './ui/Hud';
import { Timer } from './ui/Timer';
import { ManifestErrorOverlay } from './demo/DemoDashboard';
import { useManifest } from './demo/store';
import { s00 } from './scenes/s00_title';
import { s01 } from './scenes/s01_paperA';
import { s07 } from './scenes/s07_demo';

// Scene order. S2–S6 and S8 join at later checkpoints.
const mgr = new SceneManager([s00, s01, s07]);

export function App() {
  const st = useSyncExternalStore(mgr.subscribe, mgr.getState);
  const manifest = useManifest();
  const scene = mgr.scenes[st.index] ?? s00;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const stageRef = useRef<Stage | null>(null);
  const scaleRef = useRef(1);

  // 1) WebGL stage + render loop (must exist before the first scene mounts).
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const s = new Stage(canvas);
    s.resize(scaleRef.current);
    stageRef.current = s;
    mgr.setStage(s);
    setStage(s);
    const off = clock.add(() => s.render());
    clock.start();
    return () => {
      off();
      s.dispose();
    };
  }, []);

  // 2) Act tokens + mode classes; stage clear color follows --bg.
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.className = `act${scene.act}${flags.calm ? ' calm' : ''}`;
    const bg = getComputedStyle(html).getPropertyValue('--bg').trim();
    stage?.setBackground(bg || '#ffffff');
  }, [scene.act, stage]);

  // 3) Enter the scene each time its layer (re)mounts.
  useLayoutEffect(() => {
    if (layerRef.current && stage) mgr.mounted(layerRef.current);
  }, [st.mountKey, stage]);

  useEffect(() => {
    document.body.classList.toggle('debug', st.debug);
  }, [st.debug]);

  useEffect(() => {
    const offKeys = bindKeys(mgr, toggleFullscreen);
    const offCursor = bindCursorHide();
    return () => {
      offKeys();
      offCursor();
    };
  }, []);

  const onScale = useCallback((s: number) => {
    scaleRef.current = s;
    stageRef.current?.resize(s);
  }, []);

  const View = scene.View;
  return (
    <>
      <Letterbox onScale={onScale}>
        <canvas ref={canvasRef} className="gl" />
        <div className="layer" key={st.mountKey} ref={layerRef} data-scene={scene.id}>
          <View nav={st} />
        </div>
        {st.timer ? <Timer start={st.talkStart} /> : null}
        {st.debug ? <DebugHud mgr={mgr} st={st} stage={stage} /> : null}
        {st.grid ? <SceneGrid mgr={mgr} current={st.index} /> : null}
      </Letterbox>
      {manifest.status === 'error' ? <ManifestErrorOverlay issues={manifest.issues} /> : null}
      <ScreenOverlay screen={st.screen} />
    </>
  );
}
