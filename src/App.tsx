import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { SceneManager } from './engine/sceneManager';
import { Stage } from './engine/stage';
import { clock } from './engine/clock';
import { bindCursorHide, bindKeys, toggleFullscreen } from './engine/keys';
import { flags } from './fx/fx.config';
import { currentFlight, loadFlight } from './fx/paperFlight';
import { Letterbox } from './ui/Letterbox';
import { DebugHud, SceneGrid, ScreenOverlay } from './ui/Hud';
import { Timer } from './ui/Timer';
import { ManifestErrorOverlay } from './demo/DemoDashboard';
import { useManifest } from './demo/store';
import { s00 } from './scenes/s00_title';
import { g1, g2, g4 } from './scenes/s00b_ganIntro';
import { s01 } from './scenes/s01_paperA';
import { s02 } from './scenes/s02_warp';
import { s03a } from './scenes/s03a_forgerDetective';
import { s03b } from './scenes/s03b_game';
import { s03c } from './scenes/s03c_toy';
import { s03d, s03d2 } from './scenes/s03d_stylegan2';
import { s03e } from './scenes/s03e_results';
import { s03e2 } from './scenes/s03e2_compare';
import { s04 } from './scenes/s04_handoff';
import { s05 } from './scenes/paperB/s05_paperB';
import { s06 } from './scenes/paperB/s06_paperB';
import { s08 } from './scenes/s08_wrap';
import { s07 } from './scenes/s07_demo';
import { sources } from './scenes/sources';

// Scene order for the talk.
const mgr = new SceneManager([s00, g1, g2, s03b, s03c, g4, s01, s02, s03a, s03d, s03d2, s03e, s03e2, s04, s05, s06, s07, sources, s08]);
/** Scenes that show the paper-flight layer on the stage. */
const FLIGHT_SCENES = new Set(['S1', 'S2']);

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
    // Preload the paper flight (score, textures, atlases) while S0 is up.
    loadFlight(s).catch((e: unknown) => console.error('[PaperFlight]', e));
    // Debug jump: ?scene=S2&step=0&t=3.5&hold=1 (see fx.config.ts).
    const j = flags.jump.scene;
    const at = j ? mgr.scenes.findIndex((x) => x.id.toLowerCase() === j.toLowerCase()) : -1;
    if (at > 0) mgr.jumpTo(at, flags.jump.step);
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

  // Paper flight only lives in S1/S2; every other scene gets a clean, fully opaque stage.
  useLayoutEffect(() => {
    if (!stage || FLIGHT_SCENES.has(scene.id)) return;
    currentFlight()?.setVisible(false);
    stage.renderer.domElement.style.opacity = '1';
  }, [scene.id, stage]);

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
