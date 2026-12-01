import { useState } from 'react';
import type { Sample } from './schema';
import { sampleUrl } from './store';

export function classify(score: number): Sample['label'] {
  return score >= 0.5 ? 'fake' : 'real';
}

export function Tile({ sample, size, scanning = false, score, reveal = false }: {
  sample: Sample; size: number; scanning?: boolean; score?: number; reveal?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const failed = failedSrc === sample.src;
  const uncertain = score !== undefined && score >= 0.35 && score <= 0.65;
  const wrong = reveal && score !== undefined && classify(score) !== sample.label;
  const verdict = score === undefined ? '' : uncertain ? 'unsure' : classify(score);
  const state = failed ? 'error' : scanning ? 'scanning' : wrong ? 'missed' : verdict || 'idle';
  return (
    <div className={'tile tile-' + state} style={{ width: size, height: size }} data-id={sample.id}>
      {failed ? <span className="tile-dash">—</span> :
        <img src={sampleUrl(sample.src)} alt="" draggable={false} onError={() => setFailedSrc(sample.src)} />}
      {!failed && scanning && <span className="scanline" />}
      {!failed && !scanning && score !== undefined && <span className="tile-verdict">
        {wrong ? '✗ MISSED' : (reveal ? '✓ ' : '') + verdict.toUpperCase() + ' ' + score.toFixed(2)}
      </span>}
    </div>
  );
}
