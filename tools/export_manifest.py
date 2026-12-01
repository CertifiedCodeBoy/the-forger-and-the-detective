"""Run both published CNNDetection checkpoints and export measured replay assets."""

import argparse
import csv
import hashlib
import io
import json
from math import isfinite
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps

DETECTORS = (
    ("v1", "Blur+JPEG 10%", "blur_jpg_prob0.1.pth", "109a7a7406f52a3f658dcd982b58f333"),
    ("v2", "Blur+JPEG 50%", "blur_jpg_prob0.5.pth", "0c0bd6f572eaec0e8ea8ed8b033969dd"),
)
CONDITIONS = ("clean", "jpeg75", "blur1.0")
GENERATORS = (
    {"id": "sg2", "name": "StyleGAN2", "seen": False},
    {"id": "diff", "name": "Diffusion", "seen": False},
)
REQUIRED = {"path", "label", "generator", "source", "license"}
MEAN = (0.485, 0.456, 0.406)
STD = (0.229, 0.224, 0.225)


def read_inputs(csv_path):
    with csv_path.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        if not REQUIRED.issubset(reader.fieldnames or []):
            raise ValueError("CSV requires " + ", ".join(sorted(REQUIRED)))
        rows = list(reader)
    groups = {"real": 0, "sg2": 0, "diff": 0}
    seen_bytes = set()
    for row in rows:
        real = row["label"] == "real" and not row["generator"]
        fake = row["label"] == "fake" and row["generator"] in {"sg2", "diff"}
        if not (real or fake) or not row["source"].strip() or not row["license"].strip():
            raise ValueError("Every row needs a valid label, generator, source and license")
        image = csv_path.parent / row["path"]
        digest = hashlib.sha256(image.read_bytes()).hexdigest()
        if digest in seen_bytes:
            raise ValueError(f"Duplicate input image: {image}")
        seen_bytes.add(digest)
        row["path"] = image
        row["sha256"] = digest
        groups["real" if real else row["generator"]] += 1
    if not all(groups.values()) or len(set(groups.values())) != 1:
        raise ValueError("Use equally sized, nonempty real, StyleGAN2 and diffusion groups")
    return rows


def condition_image(image, condition):
    if condition == "jpeg75":
        buffer = io.BytesIO()
        image.save(buffer, "JPEG", quality=75)
        buffer.seek(0)
        with Image.open(buffer) as jpeg:
            return jpeg.convert("RGB")
    if condition == "blur1.0":
        return image.filter(ImageFilter.GaussianBlur(1))
    return image


def average_precision(labels, scores):
    """Break score ties as a group, as in the standard non-interpolated AP."""
    pairs = sorted(zip(scores, labels, strict=True), reverse=True)
    positives = sum(labels)
    total, correct, gained, ap = 0, 0, 0, 0.0
    for index, (score, label) in enumerate(pairs):
        total += 1
        correct += label
        gained += label
        if index == len(pairs) - 1 or pairs[index + 1][0] != score:
            ap += (gained / positives) * (correct / total)
            gained = 0
    return ap


def metrics_for(samples):
    metrics = []
    for detector, *_ in DETECTORS:
        for generator in GENERATORS:
            for condition in CONDITIONS:
                cell = [s for s in samples if s["condition"] == condition and s["generator"] in (None, generator["id"])]
                labels = [int(s["label"] == "fake") for s in cell]
                scores = [s["scores"][detector] for s in cell]
                accuracy = sum((score >= 0.5) == label for score, label in zip(scores, labels, strict=True)) / len(cell)
                metrics.append({
                    "detector": detector, "generator": generator["id"], "condition": condition,
                    "acc": accuracy, "ap": average_precision(labels, scores), "n": len(cell),
                })
    return metrics


def load_model(weight, digest, device):
    import torch
    from torchvision.models import resnet50

    with weight.open("rb") as handle:
        actual = hashlib.file_digest(handle, lambda: hashlib.md5(usedforsecurity=False)).hexdigest()
    if actual != digest:
        raise ValueError(f"Checkpoint does not match the published checksum: {weight}")
    model = resnet50(weights=None, num_classes=1)
    model.load_state_dict(torch.load(weight, map_location="cpu", weights_only=True)["model"])
    return model.eval().to(device)


def score_images(model, images, device, batch_size):
    import torch

    mean = torch.tensor(MEAN, device=device).view(1, 3, 1, 1)
    std = torch.tensor(STD, device=device).view(1, 3, 1, 1)
    with torch.inference_mode():
        for start in range(0, len(images), batch_size):
            array = np.stack([np.asarray(im, dtype=np.uint8) for im in images[start:start + batch_size]])
            batch = torch.from_numpy(array).permute(0, 3, 1, 2).to(device=device, dtype=torch.float32) / 255
            scores = model((batch - mean) / std).sigmoid().flatten().tolist()
            if any(not isfinite(score) for score in scores):
                raise ValueError("The detector returned a non-finite score")
            yield from scores


def export(csv_path, weight_dir, out, device, batch_size):
    rows = read_inputs(csv_path)
    files = []
    images = []
    samples = []
    for index, row in enumerate(rows):
        with Image.open(row["path"]) as opened:
            # Keep the same resize and post-processing for every class.
            original = ImageOps.fit(ImageOps.exif_transpose(opened).convert("RGB"), (256, 256), Image.Resampling.LANCZOS)
        for condition in CONDITIONS:
            identifier = f"face-{index:04d}-{condition}"
            image = condition_image(original, condition)
            images.append(image)
            files.append((identifier, image))
            samples.append({
                "id": identifier, "src": f"measured-img/{identifier}.png", "label": row["label"], "generator": row["generator"] or None,
                "condition": condition, "scores": {},
            })

    for detector, title, filename, checksum in DETECTORS:
        model = load_model(weight_dir / filename, checksum, device)
        for sample, score in zip(samples, score_images(model, images, device, batch_size), strict=True):
            sample["scores"][detector] = score
        print(f"{title}: scored {len(samples)} image conditions", flush=True)

    manifest = {
        "version": 1, "mock": False, "generators": list(GENERATORS),
        "detectors": [{"id": key, "name": title, "aug": title} for key, title, *_ in DETECTORS],
        "conditions": list(CONDITIONS), "samples": samples, "metrics": metrics_for(samples), "armsRace": [],
        "evaluation": {
            "trainingGenerator": "ProGAN", "referenceGenerator": "sg2",
            "checkpointSource": "https://github.com/PeterWang512/CNNDetection",
            "rows": len(rows), "score": "Uncalibrated sigmoid output",
        },
    }

    img_dir = out / "measured-img"
    img_dir.mkdir(parents=True, exist_ok=True)
    for identifier, image in files:
        image.save(img_dir / f"{identifier}.png")
    sources = [{"sample": f"face-{i:04d}", "source": row["source"], "license": row["license"], "sha256": row["sha256"]}
               for i, row in enumerate(rows)]
    (out / "sources.json").write_text(json.dumps(sources, indent=2) + "\n", encoding="utf-8")
    temp = out / "manifest.tmp"
    temp.write_text(json.dumps(manifest, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    temp.replace(out / "manifest.json")
    print(f"Exported {len(samples)} measured scores per detector to {out / 'manifest.json'}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inputs", type=Path, help="CSV listing licensed, labeled input images")
    parser.add_argument("--weights", required=True, type=Path)
    parser.add_argument("--out", type=Path, default=Path(".vite/evaluation"))
    parser.add_argument("--device", default="cpu", choices=("cpu", "cuda"))
    parser.add_argument("--batch", default=4, type=int)
    args = parser.parse_args()
    if args.batch < 1:
        parser.error("--batch must be positive")
    export(args.inputs, args.weights, args.out, args.device, args.batch)


if __name__ == "__main__":
    main()
