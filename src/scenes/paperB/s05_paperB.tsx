import { en } from '../../copy/en';
import { talkScene } from '../talkScene';

export const s05 = talkScene('S5', 'Paper B', ({ nav }) => (
  <section className="talk paper-b">
    <h2 className={nav.entry === 'forward' ? 'paper-glitch' : undefined}>{en.s5.title}</h2>
    <div className="paper-b-crop"><img src={import.meta.env.BASE_URL + 'paper/detector-title.png'} alt="Paper title and author block" /></div>
    <p>{en.s5.citation} · {en.s5.arxiv}</p>
  </section>
), 0, 2);
