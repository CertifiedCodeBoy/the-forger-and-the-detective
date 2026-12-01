import * as THREE from 'three';
import { flags, fx } from './fx.config';
import type { Stage } from '../engine/stage';

/**
 * PaperFlight (HANDOFF §4.7a, ADDENDUM_01 §C5): the falling sheet, the glyph peel and the dive,
 * ported from motion/paper-flight/presentation/scene.js into the app's three.js Stage.
 * The maths are unchanged and read the same SHOT score (public/paper/flight/score.json,
 * written by studio/prepare.py). 24 fps score frames map to seconds, never the reverse.
 *
 * On top of the port: the seven look upgrades (each switchable, `upg.*` knobs), the ambient word
 * tunnel, and the S2 tail: pull-back to a flat blank sheet, pencil noise, face resolve.
 */

export interface Outline {
  path: string;
  bounds: [number, number, number, number];
  color: string;
}
export interface Ink {
  key: string;
  x: number;
  y: number;
  size: number;
  yaw: number;
  start: number;
  end: number;
  turn: number;
  drift: number;
  rise: number;
}
export interface Shot {
  camera: number[][];
  sheet: number[][];
  cameraTurn: number[][];
  ink: Ink[];
  outlines: Record<string, Outline>;
  width: number;
  height: number;
  end: number;
  fps: number;
  target: [number, number];
}
interface Vocab {
  words: string[];
  keywords: string[];
}

const BASE = `${import.meta.env.BASE_URL}paper/flight/`;
const HERO = `${import.meta.env.BASE_URL}demo/hero_fake.png`;
const FPS = 24;
const ASPECT = 16 / 9;
const DEG = Math.PI / 180;
/** The page as hand-keyed for the original paper; used only when `upg.autoFrame` is off. */
const LEGACY_HOLDS: number[][] = [
  [224, 0, 1.12, 0.012, 2.62, 1.5],
  [240, 0, 1.12, 0.012, 2.62, 1.5],
  [288, -0.419, 0.417, 0.012, 1.16, 0.5],
  [306, -0.419, 0.417, 0.012, 1.16, 0.5],
];

/** S2 timeline (seconds). */
export const S2 = {
  peelFrom: 306, // S1 ends on the abstract hold at 306; S2 starts on the same frame (no jump)
  peelTo: 392, // Cut from the fiber approach straight into the pull-back
  diveFrom: 334,
  peelRate: 0.57,
  diveRate: 3.1,
  get diveAt() {
    return (this.diveFrom - this.peelFrom) / (FPS * this.peelRate);
  },
  get peelDur() {
    return this.diveAt + (this.peelTo - this.diveFrom) / (FPS * this.diveRate);
  },
  pullDur: 0.54,
  noiseDur: 0.34,
  get resolveDur() {
    return fx['resolve.dur'];
  },
  polaroidDur: 0.6,
  /** Final camera: flat on the blank sheet, the page filling ~90% of the frame height (§4.7). */
  restDist: (2 * 792) / 612 / 0.9 / 0.45,
  faceSize: 0.8,
  get pullAt() {
    return this.peelDur;
  },
  get noiseAt() {
    return this.pullAt + this.pullDur;
  },
  get resolveAt() {
    return this.noiseAt + this.noiseDur;
  },
  get polaroidAt() {
    return this.resolveAt + this.resolveDur;
  },
  get total() {
    return this.polaroidAt + this.polaroidDur;
  },
};

/** Hermite interpolation of score rows; `logColumn` interpolates logarithmically (scene.js). */
export function sample(rows: number[][], frame: number, logColumn = -1): number[] {
  let i = rows.findIndex((r, j) => j > 0 && (r[0] ?? 0) >= frame) - 1;
  if (i < 0) i = rows.length - 2;
  const row = (j: number) => rows[j] ?? [];
  const span = (row(i + 1)[0] ?? 1) - (row(i)[0] ?? 0);
  const t = Math.max(0, Math.min(1, (frame - (row(i)[0] ?? 0)) / span));
  const out: number[] = [];
  const width = row(i).length;
  for (let col = 1; col < width; col++) {
    const at = (j: number) => {
      const v = row(j)[col] ?? 0;
      return col === logColumn ? Math.log(v) : v;
    };
    const tangent = (j: number) => {
      if (!j || j === rows.length - 1) return 0;
      const l = (at(j) - at(j - 1)) / ((row(j)[0] ?? 0) - (row(j - 1)[0] ?? 0));
      const r = (at(j + 1) - at(j)) / ((row(j + 1)[0] ?? 0) - (row(j)[0] ?? 0));
      return l * r > 0 ? (2 * l * r) / (l + r) : 0;
    };
    const z =
      (2 * t ** 3 - 3 * t * t + 1) * at(i) +
      (t ** 3 - 2 * t * t + t) * span * tangent(i) +
      (-2 * t ** 3 + 3 * t * t) * at(i + 1) +
      (t ** 3 - t * t) * span * tangent(i + 1);
    out.push(col === logColumn ? Math.exp(z) : z);
  }
  return out;
}

const rotateXYZ = /* glsl */ `
vec3 rotateXYZ(vec3 v, vec3 q) {
  vec3 c = cos(q), s = sin(q);
  v = vec3(v.x, c.x*v.y - s.x*v.z, s.x*v.y + c.x*v.z);
  v = vec3(c.y*v.x + s.y*v.z, v.y, -s.y*v.x + c.y*v.z);
  return vec3(c.z*v.x - s.z*v.y, s.z*v.x + c.z*v.y, v.z);
}`;

const hash = /* glsl */ `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), u.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), u.x), u.y);
}
float fbm(vec2 p) {
  float a = .5, s = 0.;
  for (int k = 0; k < 4; k++) { s += a * vnoise(p); p *= 2.03; a *= .5; }
  return s;
}`;

// ---------------- floor: analytic sheet shadow (scene.js kind 0) + upgrade 3 ----------------
const floorVert = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const floorFrag = /* glsl */ `
uniform vec3 sheetPos;
uniform float yaw, contactOn, lowest;
varying vec3 vWorld;
void main() {
  float h = sheetPos.z;
  vec2 d = vWorld.xy - sheetPos.xy - vec2(.16, -.15) * h;
  float c = cos(yaw), s = sin(yaw);
  d = vec2(c*d.x + s*d.y, -s*d.x + c*d.y);
  vec2 outside = max(abs(d) - vec2(.88, 1.15), 0.);
  float spread = .035 + .45 * h;
  float nearShadow = exp(-dot(outside, outside) / (spread*spread)) * .15 / (1. + h*1.9);
  float halo = exp(-dot(d / vec2(1.24, 1.56), d / vec2(1.24, 1.56))) * .073 / (1. + h*.4);
  // Upgrade 3: the shadow tightens and darkens as the lowest edge nears the floor.
  float contact = contactOn * (1. - smoothstep(0., .18, lowest));
  vec2 edgeOut = max(abs(d) - vec2(1., 1.2941), 0.);
  float tight = exp(-dot(edgeOut, edgeOut) / (.0004 + .02*lowest)) * .10 * contact;
  nearShadow *= 1. + .5*contact;
  gl_FragColor = vec4(vec3(1.) - nearShadow - halo - tight, 1.);
}`;

// ---------------- sheet: curl + paper (scene.js kind 1) + upgrades 1, 2, 6 ----------------
const sheetVert = /* glsl */ `
uniform vec3 pos, rot;
uniform vec2 size, bend;
varying vec2 vUv;
varying vec3 vWorld, vNormal;
${rotateXYZ}
float curl(float x, float v) {
  return bend.x*(.85*x*x + .42*sin(2.6*v + .75*x)) + bend.y*(x*v + .45*sin(3.3*x - 1.6*v));
}
void main() {
  vUv = uv;
  vec2 xy = (uv - .5) * size;
  float v = uv.y*2. - 1.;
  vec3 p = vec3(xy, curl(xy.x, v));
  float dx = (curl(xy.x + .001, v) - p.z) * 1000.;
  float dy = (curl(xy.x, v + .001) - p.z) * 1000. * 2. / size.y;
  vNormal = rotateXYZ(normalize(vec3(-dx, -dy, 1.)), rot);
  vWorld = pos + rotateXYZ(p, rot);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}`;
const sheetFrag = /* glsl */ `
uniform sampler2D art, fiberArt;
uniform float fiberReveal, rimOn, grain, opacity, bendAmt, blank;
uniform vec2 size, target;
varying vec2 vUv;
varying vec3 vWorld, vNormal;
${hash}
void main() {
  vec3 paper = texture2D(art, vUv).rgb;
  if (fiberReveal > 0.)
    paper *= mix(vec3(1.), texture2D(fiberArt, (vec2(vWorld.y, -vWorld.x) - target) / .0075).rgb, fiberReveal);
  paper = mix(paper, vec3(.985, .983, .976), blank);
  if (!gl_FrontFacing) paper = vec3(.968, .968, .96);
  vec3 N = normalize(vNormal);
  vec3 L = normalize(vec3(-.61, .35, .9));
  float shade = clamp(.82 + .221*dot(N, L), .73, 1.);
  vec3 col = paper * shade;
  // Upgrade 2: a thin rim at the paper's edge and a soft sheen that slides as the sheet curls.
  if (rimOn > 0.) {
    vec2 e = min(vUv, 1. - vUv) * size;
    float rim = 1. - smoothstep(0., .014, min(e.x, e.y));
    vec3 V = normalize(cameraPosition - vWorld);
    float spec = pow(max(dot(N, normalize(L + V)), 0.), 24.);
    col += rimOn * (rim*.09 + spec*.11*clamp(bendAmt*4., 0., 1.));
  }
  // Upgrade 6: grain on the blank sheet (procedural fbm ~4% luminance + faint fibre lines).
  if (grain > 0.) {
    vec2 g = vWorld.xy * 140.;
    float n = fbm(g) - .5;
    float fibre = smoothstep(.985, 1., vnoise(vec2(g.x*.08, g.y*2.2)));
    col *= 1. + grain * (n*.08 - fibre*.035);
  }
  gl_FragColor = vec4(col, opacity);
}`;

// ---------------- ink: instanced original glyph outlines (scene.js kind 2) + upgrade 5 ----------------
const inkVert = /* glsl */ `
attribute vec4 iOrigin;  // start xy (page-local), em, baseline yaw
attribute vec4 iFlight;  // start frame, end frame, turn, rise
attribute vec4 iBounds;  // outline bounds l b r t (glyph units)
attribute vec4 iAtlas;   // u0, v0, step, drift
uniform float frame, dofOn, focusDist;
uniform vec2 target;
varying vec2 vUv;
varying float vSoft;
${rotateXYZ}
void main() {
  float t = clamp((frame - iFlight.x) / (iFlight.y - iFlight.x), 0., 1.);
  t *= t;
  vec2 st = iOrigin.xy;
  vec3 g = vec3(st + vec2((st.x - target.x)*.36 + iAtlas.w, (st.y - target.y)*.34) * t, .01248 + iFlight.w*t);
  vec3 centre = vec3(-g.y, g.x, g.z);
  // Upgrade 5: letters nearer than the focus plane grow a little and go soft (fake depth of field).
  float depth = length(centre - cameraPosition);
  float soft = dofOn * clamp((focusDist*.7 - depth) / (focusDist*.6), 0., 1.);
  float spin = iFlight.z * t;
  vec2 loc = vec2(mix(iBounds.x, iBounds.z, position.x), mix(iBounds.y, iBounds.w, position.y));
  vec3 off = rotateXYZ(vec3(loc * iOrigin.z * (1. + .5*soft), 0.), vec3(spin*.63, spin, iOrigin.w + spin*.38));
  g += off;
  vUv = iAtlas.xy + iAtlas.z * position.xy;
  vSoft = soft;
  gl_Position = projectionMatrix * viewMatrix * vec4(-g.y, g.x, g.z, 1.);
}`;
const inkFrag = /* glsl */ `
uniform sampler2D atlas;
uniform float opacity;
varying vec2 vUv;
varying float vSoft;
void main() {
  vec4 ink = texture2D(atlas, vUv, vSoft * 3.5);
  ink.a *= opacity * (1. - .55*vSoft);
  if (ink.a < .008) discard;
  gl_FragColor = ink;
}`;

// ---------------- ambient word tunnel (upgrade 4) ----------------
const tunnelVert = /* glsl */ `
attribute vec4 iPos;    // world xyz, size (world height)
attribute vec4 iUv;     // atlas u0 v0 w h
attribute vec4 iColor;  // rgb, alpha
uniform float rise, dofOn, focusDist, fogNear, fogFar, streak, speed;
varying vec2 vUv;
varying vec4 vColor;
varying float vSoft;
void main() {
  vec3 c = iPos.xyz + vec3(0., 0., rise);
  vec4 mv = viewMatrix * vec4(c, 1.);
  float depth = -mv.z;
  float soft = dofOn * clamp((focusDist*.6 - depth) / (focusDist*.5), 0., 1.);
  vec2 q = (position.xy - .5) * vec2(iUv.z / iUv.w, 1.) * iPos.w * (1. + .5*soft);
  // stretch along the radial screen direction with the camera's dive speed
  vec2 radial = normalize(mv.xy + 1e-5);
  q += radial * dot(q, radial) * streak * speed;
  mv.xy += q;
  vUv = iUv.xy + position.xy * iUv.zw;
  float fog = 1. - smoothstep(fogNear, fogFar, depth);
  float tooNear = smoothstep(.004, .05, depth);
  vColor = vec4(iColor.rgb, iColor.a * fog * tooNear);
  vSoft = soft;
  gl_Position = projectionMatrix * mv;
}`;
const tunnelFrag = /* glsl */ `
uniform sampler2D atlas;
uniform float opacity;
varying vec2 vUv;
varying vec4 vColor;
varying float vSoft;
void main() {
  float a = texture2D(atlas, vUv, vSoft * 3.).a * vColor.a * opacity * (1. - .5*vSoft);
  if (a < .01) discard;
  gl_FragColor = vec4(vColor.rgb, a);
}`;

// ---------------- face resolve on the blank sheet ----------------
const faceVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;
const faceFrag = /* glsl */ `
uniform sampler2D hero;
uniform float p, noise, colorMix, blurBias, time;
varying vec2 vUv;
${hash}
void main() {
  vec2 cell = floor(vUv * 320.);
  float shown = step(hash12(cell), pow(p, 1.5));
  vec3 face = texture2D(hero, vUv, blurBias).rgb;
  float grey = dot(face, vec3(.299, .587, .114));
  face = mix(vec3(grey), face, colorMix);
  // pencil-grey speckle gathering in the box, densest at the centre
  vec2 c = vUv - .5;
  float box = 1. - smoothstep(.32, .5, max(abs(c.x), abs(c.y)));
  float speck = step(hash12(cell + floor(time*14.)*17.), noise * box * 1.4) * (1. - shown);
  vec3 col = mix(vec3(.55, .55, .53), face, shown);
  float a = max(shown, speck * .7);
  if (a < .01) discard;
  gl_FragColor = vec4(col, a);
}`;

function loadTexture(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(
      url,
      (t) => {
        // No colour management: shaders output the texture's raw sRGB values, as scene.js does.
        t.anisotropy = 4;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        resolve(t);
      },
      undefined,
      () => reject(new Error(`missing ${url}`)),
    );
  });
}

function mulberry(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class PaperFlight {
  readonly group = new THREE.Group();
  readonly shot: Shot;
  private stage: Stage;
  private floor: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private sheet: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private ghosts: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[] = [];
  private ink: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private tunnel: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> | null = null;
  private tunnelCount = 0;
  private face: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private page: THREE.Texture;
  private lifted: THREE.Texture;
  /** Current score frame (S1 and the S2 peel). */
  frame = 91;
  /** Seconds into S2, or null outside S2. */
  s2: number | null = null;
  private lastCam = { dist: 1, z: 1 };
  private speed = 0;

  private constructor(stage: Stage, shot: Shot, tex: Record<string, THREE.Texture>, vocab: Vocab | null) {
    this.stage = stage;
    this.shot = shot;
    this.page = tex.page as THREE.Texture;
    this.lifted = tex.lifted as THREE.Texture;
    const fibers = tex.fibers as THREE.Texture;
    fibers.wrapS = fibers.wrapT = THREE.RepeatWrapping;

    this.floor = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.ShaderMaterial({
        vertexShader: floorVert,
        fragmentShader: floorFrag,
        uniforms: {
          sheetPos: { value: new THREE.Vector3() },
          yaw: { value: 0 },
          contactOn: { value: 1 },
          lowest: { value: 1 },
        },
        depthWrite: true,
      }),
    );
    this.floor.renderOrder = 0;

    const sheetGeo = new THREE.PlaneGeometry(1, 1, 38, 48);
    // PlaneGeometry spans -.5..+.5; the shader works from uv like scene.js does from its grid coords.
    const makeSheet = (opacity: number) =>
      new THREE.ShaderMaterial({
        vertexShader: sheetVert,
        fragmentShader: sheetFrag,
        side: THREE.DoubleSide,
        transparent: opacity < 1,
        depthWrite: opacity >= 1,
        uniforms: {
          pos: { value: new THREE.Vector3() },
          rot: { value: new THREE.Vector3() },
          size: { value: new THREE.Vector2(2, (2 * shot.height) / shot.width) },
          bend: { value: new THREE.Vector2() },
          bendAmt: { value: 0 },
          art: { value: this.page },
          fiberArt: { value: fibers },
          fiberReveal: { value: 0 },
          target: { value: new THREE.Vector2(...shot.target) },
          rimOn: { value: 1 },
          grain: { value: 0 },
          blank: { value: 0 },
          opacity: { value: opacity },
        },
      });
    this.sheet = new THREE.Mesh(sheetGeo, makeSheet(1));
    this.sheet.renderOrder = 1;
    this.sheet.frustumCulled = false;
    for (let k = 0; k < 3; k++) {
      const g = new THREE.Mesh(sheetGeo, makeSheet(0.2));
      g.renderOrder = 2;
      g.frustumCulled = false;
      this.ghosts.push(g);
    }

    this.ink = this.buildInk(shot);
    if (vocab) this.tunnel = this.buildTunnel(shot, vocab);

    this.face = new THREE.Mesh(
      new THREE.PlaneGeometry(S2.faceSize, S2.faceSize),
      new THREE.ShaderMaterial({
        vertexShader: faceVert,
        fragmentShader: faceFrag,
        transparent: true,
        depthWrite: false,
        uniforms: {
          hero: { value: tex.hero ?? null },
          p: { value: 0 },
          noise: { value: 0 },
          colorMix: { value: 0 },
          blurBias: { value: 6 },
          time: { value: 0 },
        },
      }),
    );
    this.face.position.set(0, 0, 0.0126);
    this.face.rotation.z = Math.PI / 2; // upright for the yaw-90° camera
    this.face.renderOrder = 4;
    this.face.visible = false;

    this.group.add(this.floor, this.sheet, ...this.ghosts, this.ink);
    if (this.tunnel) this.group.add(this.tunnel);
    this.group.add(this.face);
    this.group.visible = false;
    stage.scene.add(this.group);
  }

  static async load(stage: Stage): Promise<PaperFlight> {
    const [shot, page, lifted, fibers, vocab] = await Promise.all([
      fetch(`${BASE}score.json`).then((r) => {
        if (!r.ok) throw new Error('missing score.json (run motion/paper-flight/studio/prepare.py)');
        return r.json() as Promise<Shot>;
      }),
      loadTexture(`${BASE}page.png`),
      loadTexture(`${BASE}lifted.png`),
      loadTexture(`${BASE}fibers.jpg`),
      fetch(`${BASE}vocab.json`)
        .then((r) => (r.ok ? (r.json() as Promise<Vocab>) : null))
        .catch(() => null),
    ]);
    const hero = await loadTexture(HERO).catch(() => null);
    await document.fonts.load('600 48px Newsreader').catch(() => undefined);
    const tex: Record<string, THREE.Texture> = { page, lifted, fibers };
    if (hero) tex.hero = hero;
    return new PaperFlight(stage, shot, tex, vocab);
  }

  // ---------------- builders ----------------
  private buildInk(shot: Shot) {
    const size = 2048;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2d canvas unavailable');
    const shapes = Object.entries(shot.outlines);
    const cols = Math.ceil(Math.sqrt(shapes.length));
    const cell = Math.floor(size / cols);
    const tiles: Record<string, [number, number, number]> = {};
    shapes.forEach(([key, g], i) => {
      const x = (i % cols) * cell;
      const y = Math.floor(i / cols) * cell;
      const [l, b, r, t] = g.bounds;
      const sx = cell / (r - l);
      const sy = cell / (t - b);
      ctx.setTransform(sx, 0, 0, -sy, x - l * sx, y + t * sy);
      ctx.fillStyle = g.color;
      ctx.fill(new Path2D(g.path));
      tiles[key] = [x / size, 1 - (y + cell) / size, cell / size];
    });
    const atlas = new THREE.CanvasTexture(canvas);
    atlas.minFilter = THREE.LinearMipmapLinearFilter;
    atlas.anisotropy = 4;

    const geo = new THREE.InstancedBufferGeometry();
    const quad = new THREE.PlaneGeometry(1, 1);
    quad.translate(0.5, 0.5, 0); // corners at 0..1
    geo.index = quad.index;
    geo.setAttribute('position', quad.getAttribute('position'));
    const n = shot.ink.length;
    const origin = new Float32Array(n * 4);
    const flight = new Float32Array(n * 4);
    const bounds = new Float32Array(n * 4);
    const uvs = new Float32Array(n * 4);
    shot.ink.forEach((g, i) => {
      const o = shot.outlines[g.key];
      const tile = tiles[g.key] ?? [0, 0, 0];
      origin.set([g.x / 306 - 1, (396 - g.y) / 306, g.size / 306, g.yaw], i * 4);
      flight.set([g.start, g.end, g.turn, g.rise], i * 4);
      bounds.set(o ? o.bounds : [0, 0, 1, 1], i * 4);
      uvs.set([tile[0], tile[1], tile[2], g.drift], i * 4);
    });
    geo.setAttribute('iOrigin', new THREE.InstancedBufferAttribute(origin, 4));
    geo.setAttribute('iFlight', new THREE.InstancedBufferAttribute(flight, 4));
    geo.setAttribute('iBounds', new THREE.InstancedBufferAttribute(bounds, 4));
    geo.setAttribute('iAtlas', new THREE.InstancedBufferAttribute(uvs, 4));
    geo.instanceCount = n;
    const mat = new THREE.ShaderMaterial({
      vertexShader: inkVert,
      fragmentShader: inkFrag,
      transparent: true,
      depthWrite: false,
      uniforms: {
        atlas: { value: atlas },
        frame: { value: 300 },
        target: { value: new THREE.Vector2(...shot.target) },
        dofOn: { value: 1 },
        focusDist: { value: 1 },
        opacity: { value: 1 },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    mesh.visible = false;
    return mesh;
  }

  private buildTunnel(shot: Shot, vocab: Vocab) {
    const size = 2048;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2d canvas unavailable');
    const words = [...new Set([...vocab.keywords, ...vocab.words])];
    const keys = new Set(vocab.keywords.map((k) => k.toLowerCase()));
    const rowH = 60;
    ctx.font = '600 46px Newsreader, Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    const cells: { word: string; u: number; v: number; w: number; h: number }[] = [];
    let x = 4;
    let y = 4;
    for (const word of words) {
      const w = Math.ceil(ctx.measureText(word).width) + 8;
      if (x + w > size) {
        x = 4;
        y += rowH;
      }
      if (y + rowH > size) break;
      ctx.fillText(word, x + 4, y + rowH / 2);
      cells.push({ word, u: x / size, v: 1 - (y + rowH) / size, w: w / size, h: rowH / size });
      x += w;
    }
    const atlas = new THREE.CanvasTexture(canvas);
    atlas.minFilter = THREE.LinearMipmapLinearFilter;

    const count = Math.max(0, Math.round(fx['ambient.count'] * (fx.lowfx ? 0.5 : 1)));
    this.tunnelCount = count;
    const rnd = mulberry(424242);
    const [tx, ty] = shot.target;
    const axis = new THREE.Vector2(-ty, tx); // world position of the dive point
    const pos = new Float32Array(count * 4);
    const uv = new Float32Array(count * 4);
    const col = new Float32Array(count * 4);
    const accents = [
      [0xe4 / 255, 0x57 / 255, 0x2e / 255], // Act I --fake
      [0x1f / 255, 0x4f / 255, 0xd8 / 255], // Act I --real
    ];
    for (let i = 0; i < count; i++) {
      const c = cells[Math.floor(rnd() * cells.length)] ?? cells[0];
      if (!c) break;
      const isKey = keys.has(c.word.toLowerCase());
      const z = 0.03 + rnd() ** 1.25 * 1.9;
      const minR = 0.06 + 0.16 * z;
      const r = Math.max(minR, 0.05 + rnd() ** 0.8 * fx['ambient.radiusMax']);
      const a = rnd() * Math.PI * 2;
      const h = (0.012 + rnd() * 0.018) * (isKey ? fx['key.scale'] : 1);
      pos.set([axis.x + Math.cos(a) * r, axis.y + Math.sin(a) * r, z, h], i * 4);
      uv.set([c.u, c.v, c.w, c.h], i * 4);
      const accent = accents[i % 2] ?? [0, 0, 0];
      col.set(isKey ? [accent[0] ?? 0, accent[1] ?? 0, accent[2] ?? 0, 0.95] : [0.07, 0.07, 0.07, 0.5], i * 4);
    }
    const geo = new THREE.InstancedBufferGeometry();
    const quad = new THREE.PlaneGeometry(1, 1);
    quad.translate(0.5, 0.5, 0);
    geo.index = quad.index;
    geo.setAttribute('position', quad.getAttribute('position'));
    geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(pos, 4));
    geo.setAttribute('iUv', new THREE.InstancedBufferAttribute(uv, 4));
    geo.setAttribute('iColor', new THREE.InstancedBufferAttribute(col, 4));
    geo.instanceCount = count;
    const mat = new THREE.ShaderMaterial({
      vertexShader: tunnelVert,
      fragmentShader: tunnelFrag,
      transparent: true,
      depthWrite: false,
      uniforms: {
        atlas: { value: atlas },
        rise: { value: 0 },
        opacity: { value: 0 },
        dofOn: { value: 1 },
        focusDist: { value: 1 },
        fogNear: { value: fx['fog.near'] },
        fogFar: { value: fx['fog.far'] },
        streak: { value: fx['streak.k'] },
        speed: { value: 0 },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    mesh.visible = false;
    return mesh;
  }

  // ---------------- state ----------------
  setVisible(v: boolean): void {
    this.group.visible = v;
  }
  get visible(): boolean {
    return this.group.visible;
  }

  private cameraRows(): number[][] {
    if (fx['upg.autoFrame']) return this.shot.camera;
    const holds = new Set(LEGACY_HOLDS.map((r) => r[0]));
    return [...this.shot.camera.filter((r) => !holds.has(r[0] ?? -1)), ...LEGACY_HOLDS].sort(
      (a, b) => (a[0] ?? 0) - (b[0] ?? 0),
    );
  }

  /** Score pose at `frame`: sheet + camera (x, y, z, dist, tilt°, yaw°). */
  private pose(frame: number) {
    const cam = sample(this.cameraRows(), frame, 4);
    const yaw = sample(this.shot.cameraTurn, frame)[0] ?? 0;
    return { cam: [...cam, yaw], sheet: sample(this.shot.sheet, frame) };
  }

  private applySheet(m: THREE.ShaderMaterial, s: number[]) {
    const u = m.uniforms;
    (u.pos?.value as THREE.Vector3).set(s[0] ?? 0, s[1] ?? 0, s[2] ?? 0);
    (u.rot?.value as THREE.Vector3).set((s[3] ?? 0) * DEG, (s[4] ?? 0) * DEG, (s[5] ?? 0) * DEG);
    (u.bend?.value as THREE.Vector2).set(s[6] ?? 0, s[7] ?? 0);
    if (u.bendAmt) u.bendAmt.value = Math.abs(s[6] ?? 0) + Math.abs(s[7] ?? 0);
  }

  /** Camera from (x, y, z, dist, tilt°, yaw°) exactly like scene.js / build_scene.py. */
  private applyCamera(c: number[], sway = 0) {
    const [x = 0, y = 0, z = 0, dist = 1, tilt = 0, yawDeg = 0] = c;
    const angle = tilt * DEG;
    const yaw = yawDeg * DEG;
    const cy = y - dist * Math.sin(angle);
    const cam = this.stage.camera;
    cam.position.set(x * Math.cos(yaw) - cy * Math.sin(yaw), x * Math.sin(yaw) + cy * Math.cos(yaw), z + dist * Math.cos(angle));
    cam.rotation.set(angle, 0, yaw, 'ZYX');
    if (sway > 0 && !flags.calm) {
      const t = performance.now() / 1000;
      cam.rotateY(fx['sway.yawDeg'] * DEG * 0.08 * sway * Math.sin((2 * Math.PI * t) / 5.2));
      cam.rotateX(fx['sway.pitchDeg'] * DEG * 0.08 * sway * Math.sin((2 * Math.PI * t) / 6.8 + 1));
      cam.rotateZ(Math.min(1.2, fx['sway.rollDeg']) * DEG * sway * Math.sin((2 * Math.PI * t) / 4.4));
    }
    cam.fov = (2 * Math.atan(0.4 / ASPECT)) / DEG; // 45 mm lens on a 36 mm sensor
    cam.aspect = ASPECT;
    cam.near = Math.max(0.00025, Math.min(0.035, dist * 0.04));
    cam.far = 40;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.speed = Math.abs(Math.log(dist / this.lastCam.dist)) * FPS;
    this.lastCam = { dist, z };
    return dist;
  }

  /** Render state for a score frame (S1 and the S2 peel). */
  setFrame(frame: number): void {
    this.frame = frame;
    this.s2 = null;
    this.compose(frame, null);
  }

  /** Render state for S2 at `t` seconds (peel → pull-back → noise → resolve). */
  setS2(t: number): void {
    this.s2 = t;
    const f = t < S2.diveAt
      ? S2.peelFrom + t * FPS * S2.peelRate
      : Math.min(S2.peelTo, S2.diveFrom + (t - S2.diveAt) * FPS * S2.diveRate);
    this.frame = f;
    this.compose(f, t);
  }

  private compose(frame: number, t: number | null) {
    const { cam, sheet } = this.pose(frame);
    const low = sheet[2] ?? 1;
    this.applySheet(this.sheet.material, sheet);

    // Floor shadow.
    const fu = this.floor.material.uniforms;
    (fu.sheetPos?.value as THREE.Vector3).set(sheet[0] ?? 0, sheet[1] ?? 0, sheet[2] ?? 0);
    if (fu.yaw) fu.yaw.value = (sheet[5] ?? 0) * DEG;
    if (fu.contactOn) fu.contactOn.value = fx['upg.contactShadow'] ? 1 : 0;
    if (fu.lowest) fu.lowest.value = Math.max(0, low - 0.012);

    // Upgrade 1: velocity-based motion blur, three ghosts at earlier sub-frames (off with lowfx).
    const blurOn = fx['upg.motionBlur'] && !fx.lowfx && frame < 182;
    const now = new THREE.Vector3(sheet[0], sheet[1], sheet[2]);
    this.ghosts.forEach((g, k) => {
      const back = sample(this.shot.sheet, frame - (k + 1) * 0.55);
      const v = now.distanceTo(new THREE.Vector3(back[0], back[1], back[2])) * FPS;
      const strength = Math.min(1, v / 1.6);
      g.visible = blurOn && strength > 0.05;
      this.applySheet(g.material, back);
      const gu = g.material.uniforms;
      if (gu.opacity) gu.opacity.value = (0.13 - k * 0.035) * strength;
      if (gu.art) gu.art.value = this.page;
      if (gu.rimOn) gu.rimOn.value = 0;
    });

    // Page texture swaps to the clean sheet when the ink lifts (frame 300, as in Blender).
    const su = this.sheet.material.uniforms;
    const peeling = t !== null && frame >= 307;
    if (su.art) su.art.value = peeling ? this.lifted : this.page;
    if (su.rimOn) su.rimOn.value = fx['upg.rimSheen'] ? 1 : 0;

    let camRow = cam;
    let fiber: number;
    let inkOpacity = 1;
    let grain = 0;
    let blank = 0;
    let sway = 0;
    if (t === null || t < S2.pullAt) {
      const p = Math.max(0, Math.min(1, (frame - 332) / 48));
      fiber = p * p * (3 - 2 * p);
      sway = frame > 306 && frame < 374 ? Math.sin((Math.PI * (frame - 306)) / 68) : 0;
    } else {
      // Pull back from the fiber detail to the blank sheet.
      const k = Math.min(1, (t - S2.pullAt) / S2.pullDur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
      const [x = 0, y = 0, z = 0.012, d = 0.0085, tilt = 0, yaw = 90] = cam;
      camRow = [x * (1 - e), y * (1 - e), z, Math.exp(Math.log(d) * (1 - e) + Math.log(S2.restDist) * e), tilt * (1 - e), yaw];
      const dist = camRow[3] ?? 1;
      fiber = 1 - Math.max(0, Math.min(1, (dist - 0.03) / 0.25));
      inkOpacity = Math.max(0, 1 - k * 3);
      grain = fx['upg.grain'] ? e : 0;
      blank = e;
    }
    if (su.fiberReveal) su.fiberReveal.value = fiber;
    if (su.grain) su.grain.value = grain;
    if (su.blank) su.blank.value = blank;

    const dist = this.applyCamera(camRow, sway);

    // Ink: visible from frame 300; fades while the camera pulls back.
    this.ink.visible = peeling && inkOpacity > 0;
    const iu = this.ink.material.uniforms;
    if (iu.frame) iu.frame.value = frame;
    if (iu.opacity) iu.opacity.value = inkOpacity;
    if (iu.dofOn) iu.dofOn.value = fx['upg.dof'] ? 1 : 0;
    if (iu.focusDist) iu.focusDist.value = dist;

    // Tunnel: words beside the camera during the peel and dive.
    if (this.tunnel) {
      const env =
        Math.min(1, Math.max(0, (frame - 306) / 16)) * Math.min(1, Math.max(0, (380 - frame) / 18));
      const on = t !== null && fx['upg.tunnel'] && !flags.calm && env > 0 && t < S2.pullAt;
      this.tunnel.visible = on;
      const tu = this.tunnel.material.uniforms;
      if (tu.opacity) tu.opacity.value = env;
      if (tu.rise) tu.rise.value = Math.max(0, frame - 300) * 0.004;
      if (tu.dofOn) tu.dofOn.value = fx['upg.dof'] ? 1 : 0;
      if (tu.focusDist) tu.focusDist.value = dist;
      if (tu.speed) tu.speed.value = Math.min(4, this.speed);
      if (tu.fogNear) tu.fogNear.value = fx['fog.near'];
      if (tu.fogFar) tu.fogFar.value = fx['fog.far'];
      if (tu.streak) tu.streak.value = fx['streak.k'];
    }

    // Face: pencil noise rises, then the generated face resolves out of it.
    const fu2 = this.face.material.uniforms;
    if (t !== null && t >= S2.noiseAt) {
      this.face.visible = true;
      const n = Math.min(1, (t - S2.noiseAt) / S2.noiseDur);
      const p = Math.max(0, Math.min(1, (t - S2.resolveAt) / S2.resolveDur));
      const blurPx = p < 0.33 ? 64 - (40 * p) / 0.33 : p < 0.66 ? 24 - (16 * (p - 0.33)) / 0.33 : 8 * (1 - (p - 0.66) / 0.34);
      if (fu2.noise) fu2.noise.value = fx['noise.amp'] * n * (1 - p);
      if (fu2.p) fu2.p.value = p;
      if (fu2.colorMix) fu2.colorMix.value = Math.max(0, (p - 0.7) / 0.3);
      if (fu2.blurBias) fu2.blurBias.value = Math.log2(1 + blurPx);
      if (fu2.time) fu2.time.value = performance.now() / 1000;
    } else {
      this.face.visible = false;
    }
  }

  /** Hide the GL face (the DOM polaroid takes over at exactly the same rectangle). */
  setFaceVisible(v: boolean): void {
    this.face.material.visible = v;
  }

  /** The face quad's rectangle in 1920×1080 design pixels (for the DOM polaroid). */
  faceRect(): { x: number; y: number; w: number; h: number } {
    const cam = this.stage.camera;
    cam.updateMatrixWorld();
    this.face.updateMatrixWorld(true);
    const half = S2.faceSize / 2;
    const pts = [
      [-half, -half],
      [half, half],
    ].map(([a = 0, b = 0]) => {
      const v = new THREE.Vector3(a, b, 0.0126).applyMatrix4(this.face.matrixWorld);
      v.project(cam);
      return [(v.x * 0.5 + 0.5) * 1920, (1 - (v.y * 0.5 + 0.5)) * 1080];
    });
    const xs = pts.map((p) => p[0] ?? 0);
    const ys = pts.map((p) => p[1] ?? 0);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }

  /** Frames → seconds for S1 steps. */
  static seconds(fromFrame: number, toFrame: number): number {
    return Math.abs(toFrame - fromFrame) / FPS;
  }

  get counts(): { glyphs: number; tunnel: number } {
    return { glyphs: this.shot.ink.length, tunnel: this.tunnelCount };
  }
}

// ---------------- one shared instance (preloaded by App, used by S1 and S2) ----------------
let loading: Promise<PaperFlight> | null = null;
let instance: PaperFlight | null = null;
let loadError: string | null = null;

export function loadFlight(stage: Stage): Promise<PaperFlight> {
  if (!loading) {
    loading = PaperFlight.load(stage).then(
      (f) => {
        instance = f;
        return f;
      },
      (e: unknown) => {
        loadError = e instanceof Error ? e.message : String(e);
        throw e;
      },
    );
  }
  return loading;
}

export function flightLoading(): Promise<PaperFlight> | null {
  return loading;
}

export function currentFlight(): PaperFlight | null {
  return instance;
}

export function flightError(): string | null {
  return loadError;
}

/**
 * Calm mode (§4.3): no flight. Snapshot the canvas, apply the end state underneath, crossfade 600 ms.
 * The snapshot is taken right after a render in the same task, so no preserveDrawingBuffer is needed.
 */
export function calmCrossfade(stage: Stage, layer: HTMLElement, apply: () => void): void {
  stage.render();
  const img = document.createElement('img');
  img.className = 'calm-snap';
  img.src = stage.renderer.domElement.toDataURL('image/png');
  layer.prepend(img);
  apply();
  img.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-in-out', fill: 'forwards' }).onfinish =
    () => img.remove();
}
