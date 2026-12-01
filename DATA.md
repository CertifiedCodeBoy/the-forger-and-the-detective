# DATA

Every data source, model id, license and seed used by the project (HANDOFF §6.1, rule 6).
Synthetic faces only; real images appear only as samples from a properly licensed face dataset.

## Current contents

| Path | What | Source | License | Seed |
|---|---|---|---|---|
| `public/demo/manifest.json`, `public/demo/measured-img/` | **Measured replay**: 24 source portraits, with clean, JPEG and blur variants scored by both published CNNDetection checkpoints | [Data sources and per-image credits](public/demo/data-sources.html) | Per-image and upstream terms recorded in the sources page | Fixed source cohort |
| `public/demo/img/*.jpg` | Earlier mock placeholders, available for regeneration | `tools/make_mock_manifest.py` | generated, no third-party data | 7 |

## To record (experiment stream)

| Split | Source / model id | License | Seeds | Count |
|---|---|---|---|---|
| `real/train`, `real/test` | | | | |
| `fake_seen/train`, `fake_seen/test` | | | | |
| `fake_unseen/test` | | | | |
| `public/demo/hero_fake.png` | | | | |

The face reveal and burning exhibit use StyleGAN2 sample `face-0008` from the measured cohort. Its attribution and upstream terms are recorded in the sources page.

## Pretrained evaluation

The first evaluation uses eight CC BY or CC0 FFHQ photos and eight generated faces from each of the StyleGAN2 and ADM diffusion subsets of the FFHQ Image Attribution benchmark. The evaluator records the image source, attribution, stated license and source-file hash for each input in the local `sources.json`. The generated samples remain subject to the upstream dataset and model terms. The two verified CNNDetection checkpoints are cached locally. Each checkpoint scored the same 72 processed images across clean, JPEG and blur conditions. The public replay includes the measured sample variants and attribution. Detector weights and raw inputs are kept outside the public assets.
