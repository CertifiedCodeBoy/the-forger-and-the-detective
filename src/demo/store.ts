import { useSyncExternalStore } from 'react';
import { validateManifest, type Manifest, type ManifestIssue } from './schema';

// REPLAY mode (HANDOFF §5.4): everything comes from public/demo/manifest.json.

export const DEMO_BASE = `${import.meta.env.BASE_URL}demo/`;

export type ManifestState =
  | { status: 'loading' }
  | { status: 'ok'; manifest: Manifest }
  | { status: 'error'; issues: ManifestIssue[] };

let state: ManifestState = { status: 'loading' };
const listeners = new Set<() => void>();

function set(s: ManifestState): void {
  state = s;
  for (const l of listeners) l();
}

export async function loadManifest(): Promise<void> {
  try {
    const res = await fetch(`${DEMO_BASE}manifest.json`, { cache: 'no-store' });
    if (!res.ok) {
      set({ status: 'error', issues: [{ path: 'manifest.json', message: `HTTP ${res.status}` }] });
      return;
    }
    let data: unknown;
    try {
      data = await res.json();
    } catch (e) {
      set({ status: 'error', issues: [{ path: 'manifest.json', message: `invalid JSON: ${String(e)}` }] });
      return;
    }
    const v = validateManifest(data);
    set(v.ok ? { status: 'ok', manifest: v.manifest } : { status: 'error', issues: v.issues });
  } catch (e) {
    set({ status: 'error', issues: [{ path: 'manifest.json', message: String(e) }] });
  }
}

export function useManifest(): ManifestState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

/** Resolve a sample's `src` (relative to manifest.json). */
export function sampleUrl(src: string): string {
  return `${DEMO_BASE}${src}`;
}
