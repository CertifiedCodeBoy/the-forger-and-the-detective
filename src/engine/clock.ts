// Single rAF loop. Drives the WebGL stage and the debug fps readout.

type Tick = (dt: number, now: number) => void;

class Clock {
  private ticks = new Set<Tick>();
  private last = 0;
  private running = false;
  private sceneStart = performance.now();
  private frames = 0;
  private fpsWindowStart = performance.now();
  /** Frames per second, averaged over ~0.5s windows. */
  fps = 0;

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.loop);
  }

  private loop = (now: number): void => {
    if (!this.running) return;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.frames++;
    if (now - this.fpsWindowStart >= 500) {
      this.fps = (this.frames * 1000) / (now - this.fpsWindowStart);
      this.frames = 0;
      this.fpsWindowStart = now;
    }
    for (const t of this.ticks) t(dt, now);
    requestAnimationFrame(this.loop);
  };

  add(t: Tick): () => void {
    this.ticks.add(t);
    return () => this.ticks.delete(t);
  }

  /** Reset the per-scene clock (debug `t`). */
  markScene(): void {
    this.sceneStart = performance.now();
  }

  /** Seconds since the current scene was entered. */
  sceneTime(): number {
    return (performance.now() - this.sceneStart) / 1000;
  }
}

export const clock = new Clock();
