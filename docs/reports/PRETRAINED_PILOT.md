# First measured replay

Both released CNNDetection ResNet-50 checkpoints ran successfully on CPU. No weights were trained or updated. The eight real photos are shared across both comparisons in each condition. Each accuracy cell contains 16 images, eight real and eight generated. The source sample was selected from available files in source order, so these are demonstration results for this small set.

| Clean comparison | Blur+JPEG 10% | Blur+JPEG 50% |
| --- | ---: | ---: |
| FFHQ vs StyleGAN2 | 16/16 | 12/16 |
| FFHQ vs ADM diffusion | 8/16 | 8/16 |

The cleaner teaching moment is that both checkpoints give the same clean diffusion accuracy at the fixed 0.5 cutoff, while their average precision differs. The 10% checkpoint has approximately 0.56 AP and the 50% checkpoint approximately 0.81 AP on that cell. A detector can rank several fakes higher and still classify the same number of examples correctly at a particular cutoff.

Both checkpoints were trained on ProGAN. StyleGAN2 is the comparison reference. ADM diffusion is the second test family. The 10% and 50% labels describe the published training augmentation settings. These are uncalibrated scores and the sample is too small to rank detectors in general.

The public measured replay includes all 72 image variants, the full metrics matrix and attribution for the 24 source portraits. The detector weights and raw inputs stay local. See the evaluation instructions under colab/README.md.
