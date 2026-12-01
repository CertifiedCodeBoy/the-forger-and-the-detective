import { en } from '../../copy/en';
import { talkScene } from '../talkScene';

const base = import.meta.env.BASE_URL + 'paper/';
const figureByStep = {
  2: { file: 'detector-robustness.png', caption: en.s6.augmentationFigure },
  3: { file: 'detector-generalization.png', caption: en.s6.beats[3].line },
  4: { file: 'detector-frequency.png', caption: en.s6.frequencyFigure },
} as const;

function EvidenceSorter({ trained }: { trained: boolean }) {
  const { sorter } = en.s6;
  return (
    <div className={'sorter ' + (trained ? 'sorter-test' : 'sorter-train')}>
      <div className="sorter-input">
        <div className="sorter-card">{sorter.real}</div>
        <div className="sorter-card">{sorter.progan}</div>
      </div>
      <span className="sorter-arrow" aria-hidden="true">→</span>
      <div className="sorter-model">
        <span>{trained ? sorter.locked : sorter.training}</span>
        <strong>{sorter.detector}</strong>
        {trained && <span className="sorter-lock" aria-hidden="true" />}
      </div>
      {trained && (
        <>
          <span className="sorter-arrow" aria-hidden="true">←</span>
          <div className="sorter-output">
            <p>{sorter.testing}</p>
            <ul>{sorter.examples.map(label => <li className="sorter-card" key={label}>{label}</li>)}</ul>
          </div>
        </>
      )}
    </div>
  );
}

export const s06 = talkScene('S6', 'The detector study', ({ nav }) => {
  const beat = en.s6.beats[nav.step] ?? en.s6.beats[0];
  const figure = figureByStep[nav.step as keyof typeof figureByStep];
  return (
    <section className="talk paper-b">
      <h2>{beat.title}</h2>
      {nav.step === 3 ? null : <p>{beat.line}</p>}
      {nav.step < 2 && <EvidenceSorter key={nav.step} trained={nav.step === 1} />}
      {figure && (
        <figure key={nav.step} className="paper-b-crop detector-figure">
          <img src={base + figure.file} alt={figure.caption} />
          <figcaption>{figure.caption}</figcaption>
        </figure>
      )}
      {nav.step === 4 && <p className="paper-b-takeaway">{en.s6.last}</p>}
    </section>
  );
}, 4, 2);
