/**
 * S3a: the discriminator's "FAKE" print burns (step 2).
 *
 * Paper burns as a front, not a wipe: ahead of the front the print browns (scorch), at the front a
 * thin ember line glows and flickers, behind it a ragged band of char, then nothing. The front starts
 * at one lit point on the bottom edge and climbs faster than it spreads sideways or down, because the
 * flames preheat the paper above them. Flames, smoke and a few sparks are particles that move in real
 * time, independent of how fast the front advances.
 *
 * While burning, the print is redrawn into the canvas (photo, border, caption, shadow) and the DOM
 * print is hidden; at progress 0 or 1 the DOM print is shown or removed again.
 */

/** Design-px margins of the canvas around the print: room for flames and smoke to rise. */
const PAD = { left: 120, top: 260, right: 120, bottom: 70 };
/** Canvas pixels per design pixel (sharp on a 1920 projector). */
const R = 2;
/** Total burn time the scene should give the tween (seconds). */
export const BURN_SECONDS = 5.6;

// Progress phases: the corner catches, the front spreads, the last flames and smoke die out.
const IGNITE_END = 0.1;
const SPREAD_END = 0.88;

// Front bands in design px.
const SCORCH = 20;
const EMBER = 2.6;
const CHAR_MIN = 4;
const CHAR_VAR = 10;

/** Kept for the canvas element's initial attributes; the real size is set from the print. */
export const burnCanvasSize = { width: 4, height: 4 };

// ---------------- deterministic value noise ----------------
function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm(x: number, y: number): number {
  let s = 0;
  let a = 0.5;
  for (let k = 0; k < 4; k++) {
    s += a * noise(x, y);
    x *= 2.03;
    y *= 2.03;
    a *= 0.5;
  }
  return s / 0.9375;
}
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------- particles ----------------
interface Particle {
  kind: 0 | 1 | 2; // flame, smoke, spark
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  seed: number;
}

/**
 * Pre-tinted soft sprites, one per flame age bin. Drawn source-over (not additive): on a white slide
 * additive light would vanish, so the colour has to be in the paint, from a pale-yellow base to a
 * red-orange tip.
 */
function flameSprites(): HTMLCanvasElement[] {
  const stops: [number, [number, number, number], number][] = [
    [0, [255, 236, 160], 0.95],
    [0.2, [255, 196, 64], 0.92],
    [0.45, [250, 128, 28], 0.8],
    [0.72, [214, 66, 18], 0.5],
    [1, [150, 34, 14], 0],
  ];
  const out: HTMLCanvasElement[] = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 15;
    let j = 0;
    while (j < stops.length - 2 && (stops[j + 1]?.[0] ?? 1) < a) j++;
    const s0 = stops[j];
    const s1 = stops[j + 1];
    if (!s0 || !s1) continue;
    const t = clamp01((a - s0[0]) / (s1[0] - s0[0]));
    const rgb = s0[1].map((v, k) => Math.round(lerp(v, s1[1][k] ?? v, t))).join(',');
    const alpha = lerp(s0[2], s1[2], t);
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    if (!g) continue;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${rgb},${alpha})`);
    grad.addColorStop(0.55, `rgba(${rgb},${alpha * 0.6})`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    out.push(c);
  }
  return out;
}

function softDisc(rgb: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${rgb},1)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  return c;
}

// ---------------- per-print state ----------------
interface Burn {
  w: number; // print size, design px
  h: number;
  pw: number; // print size, canvas px
  ph: number;
  src: Uint8ClampedArray; // the print, rendered at R
  hasPhoto: boolean; // false if the photo had not loaded when `src` was rendered
  out: ImageData;
  layer: HTMLCanvasElement; // the burning print (before shadow)
  dist: Float32Array; // when each canvas pixel ignites, design px of front travel
  grain: Float32Array; // 0..1 fine noise (char width, flicker phase)
  end: number; // front travel that consumes the whole print
  emitters: { x: number; y: number; d: number; up: number }[]; // front sample points (design px); up = unburnt paper above
  particles: Particle[];
  lastTime: number;
  sprites: HTMLCanvasElement[];
  smoke: HTMLCanvasElement;
  spark: HTMLCanvasElement;
}

const burns = new WeakMap<HTMLCanvasElement, Burn>();

const photoReady = (print: HTMLElement) => {
  const img = print.querySelector('img');
  return !img || (img.complete && img.naturalWidth > 0);
};

/** Render the DOM print (photo, white border, caption) into pixels at R. */
function renderPrint(print: HTMLElement, w: number, h: number): Uint8ClampedArray {
  const c = document.createElement('canvas');
  c.width = Math.round(w * R);
  c.height = Math.round(h * R);
  const g = c.getContext('2d');
  if (!g) return new Uint8ClampedArray(c.width * c.height * 4);
  g.scale(R, R);
  const style = getComputedStyle(print);
  g.fillStyle = style.backgroundColor || '#fff';
  g.fillRect(0, 0, w, h);
  const img = print.querySelector('img');
  if (img && img.complete && img.naturalWidth) {
    const sw = img.naturalWidth;
    const sh = img.naturalHeight;
    const s = Math.max(img.offsetWidth / sw, img.offsetHeight / sh); // object-fit: cover
    const cw = img.offsetWidth / s;
    const ch = img.offsetHeight / s;
    g.drawImage(img, (sw - cw) / 2, (sh - ch) / 2, cw, ch, img.offsetLeft - print.offsetLeft, img.offsetTop - print.offsetTop, img.offsetWidth, img.offsetHeight);
  }
  const cap = print.querySelector('figcaption');
  if (cap?.textContent) {
    const cs = getComputedStyle(cap);
    g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    g.fillStyle = cs.color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
    g.fillText(cap.textContent, w / 2, cap.offsetTop - print.offsetTop + lh / 2);
  }
  return g.getImageData(0, 0, c.width, c.height).data;
}

function setup(print: HTMLElement, canvas: HTMLCanvasElement): Burn {
  const w = print.offsetWidth;
  const h = print.offsetHeight;
  const cw = w + PAD.left + PAD.right;
  const ch = h + PAD.top + PAD.bottom;
  canvas.width = Math.round(cw * R);
  canvas.height = Math.round(ch * R);
  canvas.style.inset = 'auto'; // first: `inset` would reset left/top set before it
  Object.assign(canvas.style, {
    left: `${print.offsetLeft - PAD.left}px`,
    top: `${print.offsetTop - PAD.top}px`,
    width: `${cw}px`,
    height: `${ch}px`,
  });

  const pw = Math.round(w * R);
  const ph = Math.round(h * R);
  const src = renderPrint(print, w, h);
  const dist = new Float32Array(pw * ph);
  const grain = new Float32Array(pw * ph);
  // Lit on the bottom edge, right of centre. Upward travel is cheap, sideways normal, downward slow.
  const ix = w * 0.72;
  const iy = h + 2;
  let end = 0;
  for (let py = 0; py < ph; py++) {
    for (let px = 0; px < pw; px++) {
      const x = px / R;
      const y = py / R;
      const dx = x - ix;
      const dy = y - iy;
      // Upward speed varies across the print, so the front climbs in tongues rather than a dome.
      const along = dy < 0 ? dy * (0.42 + 0.42 * fbm(x / 30 + 5, 3.7)) : dy * 1.7;
      let d = Math.hypot(dx, along);
      d *= 0.66 + 0.68 * fbm(x / 34, y / 34); // uneven paper: tongues and bays in the front
      d += 16 * (fbm(x / 11 + 31, y / 11 + 9) - 0.5); // smaller bays
      d += 6 * (fbm(x / 3.5 + 13, y / 3.5 - 4) - 0.5); // ragged fibre edge
      const i = py * pw + px;
      dist[i] = d;
      grain[i] = fbm(x / 3.2 - 40, y / 3.2 + 17);
      if (d > end) end = d;
    }
  }
  const emitters: Burn['emitters'] = [];
  for (let y = 1; y < h; y += 3) {
    for (let x = 1; x < w; x += 3) {
      const at = (yy: number) => dist[Math.round(Math.max(0, yy) * R) * pw + Math.round(x * R)] ?? 0;
      const d = at(y);
      emitters.push({ x, y, d, up: clamp01((at(y - 5) - d) / 5) });
    }
  }
  const layer = document.createElement('canvas');
  layer.width = pw;
  layer.height = ph;
  const out = new ImageData(pw, ph);
  return {
    w,
    h,
    pw,
    ph,
    src,
    hasPhoto: photoReady(print),
    out,
    layer,
    dist,
    grain,
    end: end + CHAR_MIN + CHAR_VAR + 2,
    emitters,
    particles: [],
    lastTime: -1,
    sprites: flameSprites(),
    smoke: softDisc('58,50,46'),
    spark: softDisc('255,170,60'),
  };
}

/** Front travel (design px) at `progress`: slow catch, then a spread that speeds up as flames grow. */
function frontAt(b: Burn, progress: number): number {
  if (progress < IGNITE_END) return lerp(-6, 10, progress / IGNITE_END);
  const t = clamp01((progress - IGNITE_END) / (SPREAD_END - IGNITE_END));
  return lerp(10, b.end, t ** 1.18);
}

/** Paint the burning print: scorch, ember line, char, holes. */
function paintPaper(b: Burn, front: number, time: number): number {
  const { src, dist, grain } = b;
  const o = b.out.data;
  let live = 0;
  for (let i = 0, n = dist.length; i < n; i++) {
    const s = (dist[i] ?? 0) - front; // >0 not reached yet, <0 already burning
    const k = i * 4;
    const r = src[k] ?? 255;
    const g = src[k + 1] ?? 255;
    const bl = src[k + 2] ?? 255;
    const gr = grain[i] ?? 0.5;
    if (s >= SCORCH) {
      o[k] = r;
      o[k + 1] = g;
      o[k + 2] = bl;
      o[k + 3] = 255;
      live++;
      continue;
    }
    const flick = 0.62 + 0.38 * Math.sin(time * (7 + gr * 6) + gr * 40);
    if (s >= 0) {
      // Scorch: the paper browns, then darkens, as the front approaches.
      const a = (1 - s / SCORCH) ** 2.2;
      const glow = Math.exp(-s / EMBER) * flick;
      o[k] = r * lerp(1, 0.42, a) * lerp(1, 0.55, a * a) + glow * 255;
      o[k + 1] = g * lerp(1, 0.27, a) * lerp(1, 0.5, a * a) + glow * 120;
      o[k + 2] = bl * lerp(1, 0.12, a) * lerp(1, 0.45, a * a) + glow * 24;
      o[k + 3] = 255;
      live++;
      continue;
    }
    const charW = CHAR_MIN + CHAR_VAR * gr;
    if (-s < charW) {
      // Char: black, glowing right at the front, flaking away at the back.
      const glow = Math.exp(s / EMBER) * flick;
      const back = -s / charW;
      o[k] = 30 + glow * 255;
      o[k + 1] = 21 + glow * 112;
      o[k + 2] = 17 + glow * 22;
      o[k + 3] = back > 0.72 ? 255 * (1 - (back - 0.72) / 0.28) : 255;
      live++;
      continue;
    }
    o[k + 3] = 0;
  }
  return live;
}

function spawn(b: Burn, front: number, dt: number, fade: number): void {
  const near = b.emitters.filter((e) => Math.abs(e.d - front) < 3.2);
  if (!near.length || fade <= 0) return;
  // Flames climb off edges with paper above them; sideways and downward edges mostly smoulder.
  const pick = () => {
    for (let k = 0; k < 6; k++) {
      const e = near[Math.floor(Math.random() * near.length)];
      if (e && Math.random() < 0.2 + 0.8 * e.up) return e;
    }
    return near[Math.floor(Math.random() * near.length)];
  };
  const ox = PAD.left;
  const oy = PAD.top;
  // Emission scales with the length of the burning edge, capped so a long edge does not white out.
  const flames = Math.min(520, near.length * 13) * dt * fade;
  for (let n = 0; n < flames; n++) {
    const e = pick();
    if (!e) break;
    b.particles.push({
      kind: 0,
      x: ox + e.x + (Math.random() - 0.5) * 3,
      y: oy + e.y,
      vx: (Math.random() - 0.5) * 8,
      vy: -(22 + Math.random() * 26),
      age: 0,
      life: 0.42 + Math.random() * 0.46,
      size: 3.2 + Math.random() * 3,
      seed: Math.random() * 100,
    });
  }
  const smoke = Math.min(26, near.length * 0.9) * dt * fade;
  for (let n = 0; n < smoke; n++) {
    const e = pick();
    if (!e) break;
    b.particles.push({
      kind: 1,
      x: ox + e.x + (Math.random() - 0.5) * 6,
      y: oy + e.y - 28 - Math.random() * 18,
      vx: (Math.random() - 0.5) * 8,
      vy: -(30 + Math.random() * 18),
      age: 0,
      life: 1.3 + Math.random() * 0.9,
      size: 7 + Math.random() * 6,
      seed: Math.random() * 100,
    });
  }
  if (Math.random() < Math.min(0.5, near.length * 0.02) * dt * 8 * fade) {
    const e = pick();
    if (e)
      b.particles.push({
        kind: 2,
        x: ox + e.x,
        y: oy + e.y,
        vx: (Math.random() - 0.5) * 40,
        vy: -(50 + Math.random() * 60),
        age: 0,
        life: 0.5 + Math.random() * 0.7,
        size: 1.1 + Math.random(),
        seed: Math.random() * 100,
      });
  }
}

function step(b: Burn, dt: number, time: number): void {
  const keep: Particle[] = [];
  for (const p of b.particles) {
    p.age += dt;
    if (p.age >= p.life) continue;
    const sway = Math.sin(time * 6.5 + p.seed) + 0.5 * Math.sin(time * 11.3 + p.seed * 1.7);
    if (p.kind === 0) {
      p.vy -= 150 * dt; // buoyancy: flames accelerate upward
      p.vx += sway * 52 * dt;
      p.vx *= 1 - 2.2 * dt;
    } else if (p.kind === 1) {
      p.vy -= 10 * dt;
      p.vx += sway * 10 * dt;
    } else {
      p.vy += 40 * dt; // sparks arc a little
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    keep.push(p);
  }
  b.particles = keep.length > 1400 ? keep.slice(keep.length - 1400) : keep;
}

function drawParticles(g: CanvasRenderingContext2D, b: Burn, tail: number): void {
  for (const p of b.particles) {
    if (p.kind !== 1) continue;
    const a = p.age / p.life;
    const r = p.size * (1 + a * 3);
    g.globalAlpha = 0.07 * tail * Math.sin(Math.PI * a) ** 0.7;
    g.drawImage(b.smoke, p.x - r, p.y - r, r * 2, r * 2);
  }
  // Oldest (highest, reddest) first, so the bright bases sit on top.
  const flames = b.particles.filter((p) => p.kind === 0).sort((p, q) => q.age / q.life - p.age / p.life);
  for (const p of flames) {
    const a = p.age / p.life;
    const sprite = b.sprites[Math.min(15, Math.floor(a * 16))];
    if (!sprite) continue;
    // Tongues: tall and narrowing as they rise.
    const rx = p.size * (1 - 0.5 * a);
    const ry = p.size * (1.8 + 1.8 * a);
    g.globalAlpha = Math.min(1, (1 - a) ** 1.2 * 1.3) * Math.min(1, p.age / 0.06);
    g.drawImage(sprite, p.x - rx, p.y - ry, rx * 2, ry * 2);
  }
  g.globalCompositeOperation = 'lighter';
  for (const p of b.particles) {
    if (p.kind !== 2) continue;
    const a = p.age / p.life;
    g.globalAlpha = 0.9 * (1 - a);
    const r = p.size * 2.2;
    g.drawImage(b.spark, p.x - r, p.y - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

/**
 * Do the heavy per-pixel set-up ahead of time (call while the print is idle, e.g. on the step before
 * the burn) so the click that starts the fire does not stall.
 */
export function prepareBurn(print: HTMLElement, canvas: HTMLCanvasElement): void {
  if (burns.has(canvas)) return;
  if (!photoReady(print)) {
    print.querySelector('img')?.addEventListener('load', () => prepareBurn(print, canvas), { once: true });
    return;
  }
  burns.set(canvas, setup(print, canvas));
}

/**
 * Draw the print at `progress` (0 = untouched DOM print, 1 = gone). `time` is wall-clock seconds:
 * flames move in real time whatever the progress.
 */
export function drawPrintBurn(print: HTMLElement, canvas: HTMLCanvasElement, progress: number, time: number): void {
  const g = canvas.getContext('2d');
  if (!g) return;
  print.style.clipPath = 'none';
  if (progress <= 0 || progress >= 1) {
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (progress >= 1) burns.delete(canvas);
    else {
      const b = burns.get(canvas);
      if (b) {
        b.particles = [];
        b.lastTime = -1;
      }
    }
    print.style.visibility = 'visible';
    print.style.opacity = progress >= 1 ? '0' : '1';
    return;
  }

  let b = burns.get(canvas);
  if (!b || (b.lastTime >= 0 && time < b.lastTime)) {
    b = setup(print, canvas);
    burns.set(canvas, b);
  }
  if (!b.hasPhoto && photoReady(print)) {
    b.src = renderPrint(print, b.w, b.h);
    b.hasPhoto = true;
  }
  const dt = b.lastTime < 0 ? 1 / 60 : Math.min(0.05, time - b.lastTime);
  b.lastTime = time;

  const front = frontAt(b, progress);
  const fade = progress < SPREAD_END ? 1 : 0;
  const live = paintPaper(b, front, time);
  spawn(b, front, dt, fade);
  step(b, dt, time);

  print.style.visibility = 'hidden';
  print.style.opacity = '1';
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.setTransform(R, 0, 0, R, 0, 0);
  if (live > 0) {
    b.layer.getContext('2d')?.putImageData(b.out, 0, 0);
    // The print's shadow follows whatever paper is left.
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.13)';
    g.shadowBlur = 35 * R;
    g.shadowOffsetY = 15 * R;
    g.drawImage(b.layer, PAD.left, PAD.top, b.w, b.h);
    g.restore();
  }
  drawParticles(g, b, progress < SPREAD_END ? 1 : (1 - progress) / (1 - SPREAD_END));
}
