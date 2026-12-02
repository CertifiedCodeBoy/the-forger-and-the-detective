# Pretrained detector evaluation

The deployment uses the measured replay. This experiment runs inference with the two released CNNDetection ResNet-50 weights. Both were trained on ProGAN by the paper's authors, with blur and JPEG applied at 10% or 50%. In this evaluation, StyleGAN2 and diffusion are both outside the original training generator. The export identifies StyleGAN2 as the reference generator for comparison. The measured build uses the generator names and identifies ProGAN as the training source.

- [Paper authors' code and checkpoints](https://github.com/PeterWang512/CNNDetection)
- [SIDBench checkpoint mirror and published checksums](https://huggingface.co/dkarageo/sidbench)
- [Candidate StyleGAN2 and ADM diffusion samples, with model and seed metadata](https://huggingface.co/datasets/kaikaiyao/ffhq-image-attribution)
- [FFHQ licensing and original image credits](https://github.com/NVlabs/ffhq-dataset#license)

Use the CPU locally for a small run or use a Colab GPU if available. Keep checkpoints and downloaded inputs outside the published assets. Gather equal numbers of authentic FFHQ portraits, synthetic StyleGAN2 portraits, and synthetic diffusion portraits. Verify redistribution permission and preserve attribution per image before publishing photos. The input CSV columns are:

```text
path,label,generator,source,license
```

Paths are relative to the CSV. Authentic photos use `real` and an empty generator. Synthetic photos use `fake` and the generator ID `sg2` or `diff`. Record the original URL and author or generation provenance in the source field. Use distinct images across groups. A small run is a classroom demonstration of actual scores on that set. The resulting accuracy does not estimate performance across all generators or images.

With Python, install a matching PyTorch and TorchVision pair plus Pillow and NumPy. Download `blur_jpg_prob0.1.pth` and `blur_jpg_prob0.5.pth` to the same local directory, keeping the original filenames.

```powershell
python tools/export_manifest.py path/to/inputs.csv --weights path/to/weights
```

The exporter normalizes all inputs to 256 × 256, prepares identical JPEG and blur conditions, runs both frozen models, and records the sigmoid scores and metrics. It stages its output in `.vite/evaluation` by default, along with image attribution and hashes. Review that output and the slide descriptions before promoting it into the public site. There is no inference or network requirement in the browser.

## First measured replay

Both released CNNDetection ResNet-50 checkpoints ran successfully on CPU. No weights were trained or updated. The eight real photos are shared across both comparisons in each condition. Each accuracy cell contains 16 images, eight real and eight generated. The source sample was selected from available files in source order, so these are demonstration results for this small set.

| Clean comparison | Blur+JPEG 10% | Blur+JPEG 50% |
| --- | ---: | ---: |
| FFHQ vs StyleGAN2 | 16/16 | 12/16 |
| FFHQ vs ADM diffusion | 8/16 | 8/16 |

The cleaner teaching moment is that both checkpoints give the same clean diffusion accuracy at the fixed 0.5 cutoff, while their average precision differs. The 10% checkpoint has approximately 0.56 AP and the 50% checkpoint approximately 0.81 AP on that cell. A detector can rank several fakes higher and still classify the same number of examples correctly at a particular cutoff.

Both checkpoints were trained on ProGAN. StyleGAN2 is the comparison reference. ADM diffusion is the second test family. The 10% and 50% labels describe the published training augmentation settings. These are uncalibrated scores and the sample is too small to rank detectors in general.

