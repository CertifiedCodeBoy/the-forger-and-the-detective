import { en } from '../copy/en';
import { talkScene } from './talkScene';

const papers = [
  { title: en.paperA.title, detail: 'StyleGAN2 · CVPR 2020', href: 'https://arxiv.org/abs/1912.04958' },
  { title: en.s5.title, detail: 'CNNDetection · CVPR 2020', href: 'https://arxiv.org/abs/1912.11035' },
  { title: 'Generative Adversarial Nets', detail: 'Original GAN paper · NeurIPS 2014', href: 'https://arxiv.org/abs/1406.2661' },
  { title: 'Diffusion Models Beat GANs on Image Synthesis', detail: 'ADM · NeurIPS 2021', href: 'https://arxiv.org/abs/2105.05233' },
  { title: 'Towards the Detection of Diffusion Model Deepfakes', detail: 'Diffusion detection · arXiv:2210.14571', href: 'https://arxiv.org/abs/2210.14571' },
  { title: 'Present and Future Generalization of Synthetic Image Detectors', detail: 'Detector generalization · arXiv:2409.14128', href: 'https://arxiv.org/abs/2409.14128' },
];

const demoSources = [
  { title: 'CNNDetection · ResNet-50 checkpoints', detail: 'ProGAN training source · 10% and 50% blur/JPEG augmentation', href: 'https://github.com/PeterWang512/CNNDetection' },
  { title: 'StyleGAN2-ADA', detail: 'GAN-generated comparison portraits', href: 'https://github.com/NVlabs/stylegan2-ada-pytorch' },
  { title: 'ADM · FFHQ checkpoint', detail: 'Diffusion-generated comparison portraits', href: 'https://github.com/jychoi118/ilvr_adm' },
  { title: 'Flickr-Faces-HQ (FFHQ)', detail: 'Authentic comparison portraits', href: 'https://github.com/NVlabs/ffhq-dataset' },
  { title: 'FFHQ Image Attribution v2', detail: 'StyleGAN2-ADA and ADM sample provenance', href: 'https://huggingface.co/datasets/kaikaiyao/ffhq-image-attribution' },
  { title: 'Replay data and image credits', detail: 'Per-image credits, licenses, and the scored manifest', href: `${import.meta.env.BASE_URL}demo/data-sources.html` },
];

function SourceList({ title, items }: { title: string; items: typeof papers }) {
  return <section>
    <h3>{title}</h3>
    <ul>{items.map(({ title, detail, href }) => <li key={href}>
      <a href={href} target="_blank" rel="noopener noreferrer">{title}</a>
      <p>{detail}</p>
    </li>)}</ul>
  </section>;
}

function Sources() {
  return <section className="talk sources">
    <h2>Sources and references</h2>
    <div className="sources-columns">
      <SourceList title="Papers" items={papers} />
      <SourceList title="Demo models and data" items={demoSources} />
    </div>
  </section>;
}

export const sources = talkScene('sources', 'Sources and references', Sources, 0, 2);
