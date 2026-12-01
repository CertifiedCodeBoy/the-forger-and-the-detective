import { sampleUrl, useManifest } from '../demo/store';
import { talkScene } from './talkScene';

const base = import.meta.env.BASE_URL;

function Duel() {
  const data = useManifest();
  const sample = data.status === 'ok' ? data.manifest.samples.find(s => s.label === 'real' && s.condition === 'clean') : undefined;
  const mock = data.status === 'ok' && data.manifest.mock;
  return <section className="talk gan-duel">
    <figure className="duel-forger"><img src={base + 'demo/hero_fake.png'} alt="Generated face exhibit" /><figcaption>G(z)</figcaption></figure>
    <div className="duel-detective"><span aria-hidden="true" />D</div>
    <figure className="duel-real">
      {sample && <img src={sampleUrl(sample.src)} alt={mock ? 'Mock real-class sample' : 'Real-class sample'} />}
      <figcaption>{mock ? 'REAL · MOCK' : 'REAL'}</figcaption>
    </figure>
    <p>G wants to fool D. D wants to catch G.</p>
  </section>;
}

export const s03a = talkScene('S3a', 'Forger vs Detective', Duel);
