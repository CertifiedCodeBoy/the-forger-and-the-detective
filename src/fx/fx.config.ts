// Knobs (HANDOFF §4.7, adapted to the score-driven port of §4.7a) + URL flags (§4.3).
// Override any knob from the URL: ?sway.rollDeg=0.8 or ?upg.dof=0. Live-edit with the D panel.
// Distances are in score units (page width = 2). The from-scratch warp knobs (warp.speedMax/rampStart/
// cruiseEnd, peel.*) are gone: the SHOT score now drives the fall, peel and dive.

export const defaultKnobs = {
  // the seven look upgrades of ADDENDUM_01 §C7, each switchable
  'upg.motionBlur': true,
  'upg.rimSheen': true,
  'upg.contactShadow': true,
  'upg.tunnel': true,
  'upg.dof': true,
  'upg.grain': true,
  'upg.autoFrame': true,
  // camera sway during the dive (roll ≤ 1.2°)
  'sway.yawDeg': 7,
  'sway.pitchDeg': 2.5,
  'sway.rollDeg': 1.2,
  // ambient word tunnel
  'ambient.count': 2400,
  'ambient.radiusMax': 1.4,
  'fog.near': 0.2,
  'fog.far': 2.2,
  'streak.k': 0.06,
  'key.scale': 1.4,
  // blank sheet → face
  'resolve.dur': 1.85,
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
  /** Debug only (not in HANDOFF §4.3): ?scene=S2&step=1&f=200&t=3.5&hold=1 jumps to a scene state
   *  for reviewing and for the CP2 report stills. `f` = score frame (S1), `t` = seconds into S2. */
  jump: { scene: string | null; step: number; f: number | null; t: number | null; hold: boolean };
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
    jump: {
      scene: q.get('scene'),
      step: Number(q.get('step') ?? 0) || 0,
      f: q.get('f') === null ? null : Number(q.get('f')),
      t: q.get('t') === null ? null : Number(q.get('t')),
      hold: truthy(q.get('hold')),
    },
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
