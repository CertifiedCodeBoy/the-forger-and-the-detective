"""Mock demo manifest (HANDOFF §6.2): placeholder images + plausible random scores, same schema.

Writes public/demo/manifest.json and public/demo/img/*.jpg. Deterministic (fixed seed).
The real file from tools/export_manifest.py replaces it with zero code changes.

    python tools/make_mock_manifest.py [--out public/demo] [--per-group 24] [--seed 7]
"""

from __future__ import annotations

import argparse
import io
import json
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

SIZE = 256
GENERATORS = [
    {"id": "sg2", "name": "StyleGAN2", "seen": True},
    {"id": "diff", "name": "Diffusion", "seen": False},
]
DETECTORS = [
    {"id": "v1", "name": "Baseline", "aug": "none"},
    {"id": "v2", "name": "Robust", "aug": "blur+jpeg p=0.5"},
]
CONDITIONS = ["clean", "jpeg75", "blur1.0"]
THRESHOLD = 0.5

# Mock score model: mean P(fake) per (detector, group, condition). Placeholder only; not a result.
MEAN = {
    ("v1", "real"): {"clean": 0.12, "jpeg75": 0.22, "blur1.0": 0.25},
    ("v1", "sg2"): {"clean": 0.92, "jpeg75": 0.58, "blur1.0": 0.55},
    ("v1", "diff"): {"clean": 0.40, "jpeg75": 0.30, "blur1.0": 0.30},
    ("v2", "real"): {"clean": 0.10, "jpeg75": 0.14, "blur1.0": 0.15},
    ("v2", "sg2"): {"clean": 0.93, "jpeg75": 0.85, "blur1.0": 0.83},
    ("v2", "diff"): {"clean": 0.55, "jpeg75": 0.50, "blur1.0": 0.48},
}
HUE = {"real": (31, 79, 216), "sg2": (228, 87, 46), "diff": (255, 61, 129)}


def clamp01(x: float) -> float:
    return max(0.001, min(0.999, x))


def apply_condition(img: Image.Image, cond: str) -> Image.Image:
    if cond == "jpeg75":
        buf = io.BytesIO()
        img.save(buf, "JPEG", quality=75)
        buf.seek(0)
        return Image.open(buf).convert("RGB")
    if cond == "blur1.0":
        return img.filter(ImageFilter.GaussianBlur(1.0))
    return img


def make_image(rng: random.Random, group: str, label: str, cond: str, sid: str) -> Image.Image:
    base = HUE[group]
    top = tuple(min(255, int(c * 0.55 + rng.randint(0, 60))) for c in base)
    bot = tuple(int(c * 0.18) for c in base)
    img = Image.new("RGB", (SIZE, SIZE))
    px = img.load()
    assert px is not None
    for y in range(SIZE):
        t = y / (SIZE - 1)
        row = tuple(int(top[i] * (1 - t) + bot[i] * t) for i in range(3))
        for x in range(SIZE):
            px[x, y] = row
    d = ImageDraw.Draw(img)
    big = ImageFont.load_default(size=44)
    small = ImageFont.load_default(size=20)
    d.text((SIZE / 2, 40), "MOCK", font=small, fill=(255, 255, 255), anchor="mm")
    d.text((SIZE / 2, SIZE / 2 - 10), label.upper(), font=big, fill=(255, 255, 255), anchor="mm")
    sub = "real" if group == "real" else group
    d.text((SIZE / 2, SIZE / 2 + 36), f"{sub} · {cond}", font=small, fill=(235, 235, 235), anchor="mm")
    d.text((SIZE / 2, SIZE - 30), sid, font=small, fill=(220, 220, 220), anchor="mm")
    return apply_condition(img, cond)


def average_precision(labels: list[int], scores: list[float]) -> float:
    pairs = sorted(zip(scores, labels), key=lambda p: -p[0])
    npos = sum(labels)
    if npos == 0:
        return 0.0
    tp = 0
    ap = 0.0
    for k, (_, y) in enumerate(pairs, start=1):
        if y:
            tp += 1
            ap += tp / k
    return ap / npos


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="public/demo")
    ap.add_argument("--per-group", type=int, default=24, help="samples per group (real, sg2, diff)")
    ap.add_argument("--seed", type=int, default=7)
    args = ap.parse_args()

    rng = random.Random(args.seed)
    out = Path(args.out)
    img_dir = out / "img"
    img_dir.mkdir(parents=True, exist_ok=True)
    for old in img_dir.glob("*.jpg"):
        old.unlink()

    n = args.per_group
    # Half clean, the rest split across degraded conditions (≥25% degraded, §6.1).
    cond_cycle = ["clean"] * (n // 2) + ["jpeg75"] * (n // 4) + ["blur1.0"] * (n - n // 2 - n // 4)
    plan: list[tuple[str, str]] = []
    for i in range(n):
        for group in ("real", "sg2", "diff"):
            plan.append((group, cond_cycle[i]))

    samples = []
    for k, (group, cond) in enumerate(plan, start=1):
        sid = f"s{k:03d}"
        label = "real" if group == "real" else "fake"
        scores = {}
        for det in DETECTORS:
            mu = MEAN[(det["id"], group)][cond]
            scores[det["id"]] = round(clamp01(rng.gauss(mu, 0.14)), 3)
        make_image(rng, group, label, cond, sid).save(img_dir / f"{sid}.jpg", "JPEG", quality=90)
        samples.append(
            {
                "id": sid,
                "src": f"img/{sid}.jpg",
                "label": label,
                "generator": None if group == "real" else group,
                "condition": cond,
                "scores": scores,
            }
        )

    metrics = []
    for det in DETECTORS:
        for gen in GENERATORS:
            for cond in CONDITIONS:
                cell = [
                    s
                    for s in samples
                    if s["condition"] == cond and (s["label"] == "real" or s["generator"] == gen["id"])
                ]
                y = [1 if s["label"] == "fake" else 0 for s in cell]
                p = [s["scores"][det["id"]] for s in cell]
                acc = sum((pi >= THRESHOLD) == bool(yi) for pi, yi in zip(p, y)) / len(cell)
                metrics.append(
                    {
                        "detector": det["id"],
                        "generator": gen["id"],
                        "condition": cond,
                        "acc": round(acc, 4),
                        "ap": round(average_precision(y, p), 4),
                    }
                )

    manifest = {
        "version": 1,
        "generators": GENERATORS,
        "detectors": DETECTORS,
        "conditions": CONDITIONS,
        "samples": samples,
        "metrics": metrics,
        "armsRace": [],
    }
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"mock manifest: {len(samples)} samples, {len(metrics)} metric cells -> {out / 'manifest.json'}")


if __name__ == "__main__":
    main()
