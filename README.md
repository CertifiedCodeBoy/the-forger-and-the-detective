# The Forger & The Detective

An interactive presentation about how GANs make faces that never existed, and how far a detector of such images actually reaches.

**[▶ Open the live presentation](https://the-forger-and-the-detective.vercel.app)** · arrow keys move through it

![Title slide](docs/screenshots/title.jpg)

## The story

| | Paper |
|---|---|
| **The forger** | Karras et al., [*Analyzing and Improving the Image Quality of StyleGAN*](https://arxiv.org/abs/1912.04958) (StyleGAN2), CVPR 2020 |
| **The detective** | Wang et al., [*CNN-generated images are surprisingly easy to spot… for now*](https://arxiv.org/abs/1912.11035), CVPR 2020 |

## Screenshots

### The forger: GANs and StyleGAN2

| How a GAN works | The minimax game |
|---|---|
| ![GAN diagram](docs/screenshots/gan.jpg) | ![Minimax](docs/screenshots/minimax.jpg) |
| **What StyleGAN2 changed** | **Draggable before/after** |
| ![StyleGAN2 fixes](docs/screenshots/fixes.jpg) | ![Slider](docs/screenshots/slider.jpg) |

### The detective: spotting generated images

| One training generator | Cross-generator results |
|---|---|
| ![Detector training setup](docs/screenshots/detector-setup.jpg) | ![Average precision table](docs/screenshots/detector-results.jpg) |
| **Blur and JPEG robustness** | **Frequency fingerprints** |
| ![Robustness curves](docs/screenshots/detector-robustness.jpg) | ![Average spectra](docs/screenshots/detector-spectra.jpg) |

### The demo: catch the fake

![Detector dashboard](docs/screenshots/demo-diff.jpg)

| Real or fake? | Results |
|---|---|
| ![Game](docs/screenshots/game-face.jpg) | ![Game results](docs/screenshots/game-results.jpg) |

## What we measured

The two published [CNNDetection](https://github.com/PeterWang512/CNNDetection) detectors (ResNet-50, trained on ProGAN), run on 8 real, 8 StyleGAN2 and 8 diffusion portraits. Nothing was trained by us. Accuracy at threshold 0.5, 16 images per cell:

| Detector | Fakes | Clean | JPEG 75 | Blur σ=1 |
|---|---|---:|---:|---:|
| Blur+JPEG 10% | StyleGAN2 | 100% | 56.3% | 100% |
| Blur+JPEG 10% | Diffusion | 50% | 50% | 50% |
| Blur+JPEG 50% | StyleGAN2 | 75% | 50% | 81.3% |
| Blur+JPEG 50% | Diffusion | 50% | 50% | 50% |

This is a classroom pilot, not a benchmark. See [the evaluation notes](docs/EVALUATION.md) and [data sources](docs/DATA.md).

## Run it

```bash
npm ci
npm run dev        # development
npm run build      # type-check and build into dist/
npm run preview    # serve the build
```

Fonts and assets are bundled, so it runs offline once installed. The demo replays stored scores; no model runs in the browser.

| Key | Action |
|---|---|
| → / ← | Next / previous step |
| F | Fullscreen |
| B | Black screen |
| 1 – 4 | Demo scenarios |
| H | Real-or-fake game (R = real, F = fake inside the game) |

## Layout

```
src/
  engine/   stage, scene manager, keyboard
  scenes/   one file per slide
  fx/       paper flight, ink and burn effects
  demo/     detector dashboard and game
  copy/     on-screen text and paper results
public/     images, figures, measured demo data
tools/      scripts that regenerate assets and run the evaluation
docs/       evaluation notes, data sources, screenshots
```

Built with React, TypeScript, Vite, GSAP and three.js.

## Credits and licences

- Figures and page renders from the two papers belong to their authors and are included for academic discussion.
- Face images keep their original terms (FFHQ photos under their individual licences, generated samples under upstream dataset and model terms). See the [per-image credits](public/demo/data-sources.html). These images are not covered by any licence on the code.
- `tools/extract_glyphs.py` expects the StyleGAN2 PDF at `assets/paper.pdf`, and `tools/crop_paper_figures.py` expects both papers in `docs/papers/`. Download them from the arXiv links above; they are not redistributed here.
