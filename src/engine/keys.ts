import type { SceneManager } from './sceneManager';

/** Keyboard map (HANDOFF §4.3). `N` (presenter notes) is cut-list #4 and not wired. */
export function bindKeys(mgr: SceneManager, onFullscreen: () => void): () => void {
  const onKey = (e: KeyboardEvent): void => {
    if (e.defaultPrevented) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // keep browser shortcuts (Ctrl+R etc.)
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
    const st = mgr.getState();
    if (st.grid) return; // the grid overlay handles its own keys
    const k = e.key;
    let handled = true;
    switch (k) {
      case 'ArrowRight':
        if (e.shiftKey) mgr.skip();
        else mgr.next();
        break;
      case ' ':
        if (mgr.current.id === 'S3c') break;
        mgr.next();
        break;
      case 'PageDown':
        mgr.next();
        break;
      case 'ArrowLeft':
      case 'PageUp':
        mgr.prev();
        break;
      case 'f':
      case 'F':
        onFullscreen();
        break;
      case 'b':
      case 'B':
      case '.':
        mgr.toggleScreen('black');
        break;
      case 'w':
      case 'W':
        mgr.toggleScreen('white');
        break;
      case 'g':
      case 'G':
        mgr.toggleGrid();
        break;
      case 'r':
      case 'R':
        mgr.restart();
        break;
      case 't':
      case 'T':
        mgr.toggleTimer();
        break;
      case 'd':
      case 'D':
        mgr.toggleDebug();
        break;
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
  };
  const onClick = (event: MouseEvent) => {
    if (mgr.getState().grid || !(event.target instanceof Element)) return;
    if (event.target.closest('button,a,input,select,.lil-gui,.demo,.no-advance')) return;
    const layer = event.target.closest('.frame')?.querySelector('.layer');
    if (!layer) return;
    const bounds = layer.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    mgr.next({ x: (event.clientX - bounds.left) * 1920 / bounds.width, y: (event.clientY - bounds.top) * 1080 / bounds.height });
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('click', onClick);
  return () => {
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('click', onClick);
  };
}

export function toggleFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen().catch(() => undefined);
}

/** Hide the cursor after 1.5s without mouse movement (§4.3). */
export function bindCursorHide(): () => void {
  let timer = 0;
  const show = (): void => {
    document.body.classList.remove('cursor-hidden');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => document.body.classList.add('cursor-hidden'), 1500);
  };
  show();
  window.addEventListener('mousemove', show);
  window.addEventListener('mousedown', show);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('mousemove', show);
    window.removeEventListener('mousedown', show);
  };
}
