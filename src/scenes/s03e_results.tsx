import { results } from '../copy/results';
import { talkScene } from './talkScene';

export const s03e = talkScene('S3e', 'Paper A results', () => (
  <section className="talk">
    <h2>StyleGAN2 results</h2>
    <dl className="talk-results">{(results.length ? results : [{ label: 'FID', value: null }]).map(r =>
      <div key={r.label}><dt>{r.label}</dt><dd>{r.value === null ? <>— <span className="todo-pdf">TODO_FROM_PDF</span></> : [r.value, r.unit].filter(v => v !== undefined).join(' ')}</dd></div>)}</dl>
    <figure><img className="talk-figure" src={import.meta.env.BASE_URL + 'paper/stylegan-architecture.png'} alt="Figure 2 compares synthesis network designs" /><figcaption>StyleGAN2 paper, Figure 2</figcaption></figure>
  </section>
));
