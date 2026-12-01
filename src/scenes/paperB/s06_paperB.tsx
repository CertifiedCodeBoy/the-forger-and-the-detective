import { en } from '../../copy/en';
import { talkScene } from '../talkScene';

export const s06 = talkScene('S6', 'The detector study', ({ nav }) => {
  const beat = en.s6.beats[nav.step] ?? en.s6.beats[0];
  return <section className="talk paper-b">
    <h2>{beat.title}</h2>
    {nav.step === 3 && <div className="paper-b-crop"><img src={import.meta.env.BASE_URL + 'paper/detector-generalization.png'} alt="Table 2, cross-generator average precision for multiple training and augmentation conditions" /></div>}
    <p>{beat.line}</p>
    {nav.step === 4 && <p className="paper-b-takeaway">{en.s6.last}</p>}
  </section>;
}, 4, 2);
