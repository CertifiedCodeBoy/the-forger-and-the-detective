// Knobs (HANDOFF §4.7) + URL flags (§4.3).
// Override any knob from the URL: ?warp.speedMax=30. Live-edit with the D panel.

export const defaultKnobs = {
  'warp.speedMax': 22,
  'warp.rampStart': 2.0,
  'warp.cruiseEnd': 5.2,
  'sway.yawDeg': 7,
  'sway.pitchDeg': 2.5,
  'sway.rollDeg': 1.2,
  'peel.stagger': 1.2,
  'peel.liftZ': 0.3,
  'ambient.count': 8000,
  'ambient.radiusMax': 7,
  'fog.near': 4,
  'fog.far': 45,
  'streak.k': 0.06,
  'key.scale': 1.4,
  'resolve.dur': 3.0,
  'noise.amp': 0.35,
  lowfx: false,
};

export type Knobs = { -readonly [K in keyof typeof defaultKnobs]: (typeof defaultKnobs)[K] };
export type KnobKey = keyof Knobs;

export interface Flags {
  warp: 'realtime' | 'video';
  lowfx: boolean;
  calm: boolean;
  record: boolean;
  toy: 'replay' | 'live';
}

function truthy(v: string | null): boolean {
  return v !== null && v !== '0' && v !== 'false';
}

function parse(search: string): { knobs: Knobs; flags: Flags } {
  const q = new URLSearchParams(search);
  const knobs: Knobs = { ...defaultKnobs };
  for (const key of Object.keys(defaultKnobs) as KnobKey[]) {
    const raw = q.get(key);
    if (raw === null) continue;
    const def = defaultKnobs[key];
    if (typeof def === 'boolean') {
      (knobs as Record<string, unknown>)[key] = truthy(raw);
    } else {
      const n = Number(raw);
      if (Number.isFinite(n)) (knobs as Record<string, unknown>)[key] = n;
    }
  }
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const lowfx = truthy(q.get('lowfx')) || knobs.lowfx;
  knobs.lowfx = lowfx;
  const flags: Flags = {
    warp: q.get('warp') === 'video' ? 'video' : 'realtime',
    lowfx,
    calm: truthy(q.get('calm')) || Boolean(reduced),
    record: truthy(q.get('record')),
    toy: q.get('toy') === 'live' ? 'live' : 'replay',
  };
  return { knobs, flags };
}

const parsed = parse(typeof window !== 'undefined' ? window.location.search : '');

/** Live knob values. Mutated by the debug panel. */
export const fx: Knobs = parsed.knobs;
export const flags: Flags = parsed.flags;

/** DPR cap: 1.5, or 1 with lowfx (§4.7). */
export function dprCap(): number {
  return fx.lowfx ? 1 : 1.5;
}

/** Knobs that differ from defaults, for "copy JSON". */
export function changedKnobs(): Partial<Knobs> {
  const out: Partial<Knobs> = {};
  for (const key of Object.keys(defaultKnobs) as KnobKey[]) {
    if (fx[key] !== defaultKnobs[key]) (out as Record<string, unknown>)[key] = fx[key];
  }
  return out;
}
