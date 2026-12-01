import { useState } from 'react';
import type { Sample } from './schema';
import { sampleUrl } from './store';

// Sample tile (HANDOFF §5.3). CP1: idle + error states only; the rest arrive at CP4.

export type TileState = 'idle' | 'error';

export function Tile({ sample, size }: { sample: Sample; size: number }) {
  const [failed, setFailed] = useState(false);
  const state: TileState = failed ? 'error' : 'idle';
  return (
    <div className={`tile tile-${state}`} style={{ width: size, height: size }} data-id={sample.id}>
      {failed ? (
        <span className="tile-dash">—</span>
      ) : (
        <img src={sampleUrl(sample.src)} alt="" draggable={false} onError={() => setFailed(true)} />
      )}
    </div>
  );
}
