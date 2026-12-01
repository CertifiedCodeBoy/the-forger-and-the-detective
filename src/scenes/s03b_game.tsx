import { talkScene } from './talkScene';

export const s03b = talkScene('S3b', 'The game', ({ nav }) => (
  <section className="talk">
    <h2>The game</h2>
    <div className="gan-equation">
      min<sub>G</sub> max<sub>D</sub> V(D,G) ={' '}
      <span className={nav.step === 1 ? 'term active' : 'term'}>Eₓ[log D(x)]</span> +{' '}
      <span className={nav.step === 2 ? 'term active' : 'term'}>E𝓏[log(1 − D(G(z)))]</span>
    </div>
    {nav.step > 0 && <p>{nav.step === 1 ? 'D sees a real sample and wants its score to be 1.' : 'D wants the fake sample’s score to be 0. G wants it to be 1.'}</p>}
  </section>
), 2);
