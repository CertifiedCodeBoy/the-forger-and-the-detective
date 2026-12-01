import { en } from '../copy/en';
import { talkScene } from './talkScene';

const cards = [
  { title: 'Mapping network', line: 'Map latent z into intermediate style w.', diagram: 'z → Mapping network → w' },
  { title: 'Per-layer modulation', line: 'Use w to control the convolution weights at each layer.', diagram: 'w → Affine → Modulation' },
  { title: 'Weight demodulation', line: 'Normalize weights to remove the characteristic droplet artifacts.', diagram: 'Modulate → Convolve with demodulated weights' },
  { ...en.s3d.card4, diagram: 'w → Synthesis at full resolution → Image' },
];
export const s03d = talkScene('S3d', 'StyleGAN2', ({ nav }) => {
  const card = cards[nav.step] ?? cards[0]!;
  return <section className="talk"><h2>StyleGAN2</h2><article key={nav.step} className="talk-card">
    <h3>{card.title}</h3><div className="gan-diagram">{card.diagram}</div><p>{card.line}</p>
  </article></section>;
}, 3);
