import { credits } from '../copy/credits';
import { en } from '../copy/en';
import type { Manifest } from '../demo/schema';
import { useManifest } from '../demo/store';
import { ElapsedClock } from '../ui/Timer';
import type { SceneViewProps } from '../engine/sceneManager';
import { talkScene } from './talkScene';

const accuracy = (a: number | undefined) => a === undefined ? '—' : (100 * a).toFixed(1) + '%';
function findings(m?: Manifest) {
  const baseline = m?.detectors[0]?.id;
  const robust = m?.detectors[1]?.id;
  const seen = m?.generators.find(g => g.seen)?.id;
  const unseen = m?.generators.find(g => !g.seen)?.id;
  const jpeg = m?.conditions.find(c => c.startsWith('jpeg'));
  const acc = (detector?: string, generator?: string, condition = 'clean') =>
    accuracy(m?.metrics.find(x => x.detector === detector && x.generator === generator && x.condition === condition)?.acc);
  return [
    ['Clean, seen images', acc(baseline, seen)],
    ['Clean, unseen images', acc(baseline, unseen)],
    ['JPEG, unseen images · baseline → robust', jpeg ? acc(baseline, unseen, jpeg) + ' → ' + acc(robust, unseen, jpeg) : '—'],
  ];
}

function Wrap({ nav }: SceneViewProps) {
  const state = useManifest();
  const data = state.status === 'ok' ? state.manifest : undefined;
  const credit = [...credits.names, credits.module, credits.date].filter(Boolean).join(' · ');
  return <section className="talk wrap">
    <h2>{en.s8.title}</h2>
    {data?.mock && <p>Mock replay results</p>}
    <dl className="wrap-results">{findings(data).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <p>{en.s8.limit}</p><p>{en.s8.ethics}</p>
    <p className="wrap-footnote">{en.s8.footnote}</p>
    {credit && <p>{credit}</p>}
    <p>Elapsed <ElapsedClock start={nav.talkStart} /></p>
  </section>;
}

export const s08 = {
  ...talkScene('S8', 'Wrap and questions', Wrap, 0, 2),
  notes: en.qa.map(({q,a}) => q + '\n' + a).join('\n\n'),
};
