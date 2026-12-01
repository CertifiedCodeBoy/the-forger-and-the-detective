import * as THREE from 'three';
import { dprCap } from '../fx/fx.config';

export const DESIGN_W = 1920;
export const DESIGN_H = 1080;

/**
 * The one persistent WebGL canvas behind the DOM slides (HANDOFF §4.2).
 * Rendered at the letterboxed display size; effects attach to `scene` in later checkpoints.
 */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private displayScale = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.camera = new THREE.PerspectiveCamera(50, DESIGN_W / DESIGN_H, 0.1, 200);
    this.camera.position.set(0, 0, 9);
    this.camera.lookAt(0, 0, 0);
    this.resize(1);
  }

  /** `scale` = displayed size / design size (from the letterbox). */
  resize(scale: number): void {
    this.displayScale = scale;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap());
    this.renderer.setPixelRatio(Math.max(0.25, scale * dpr));
    this.renderer.setSize(DESIGN_W, DESIGN_H, false);
  }

  refreshPixelRatio(): void {
    this.resize(this.displayScale);
  }

  setBackground(css: string): void {
    this.renderer.setClearColor(new THREE.Color(css), 1);
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.renderer.dispose();
  }
}
