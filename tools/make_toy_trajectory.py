"""Record 120 deterministic states of the 1D GAN used in Part A."""

import json
import math
from pathlib import Path

import numpy as np


def record():
    seed = 1945

    def uniform():
        nonlocal seed
        seed = (1664525 * seed + 1013904223) & 0xFFFFFFFF
        return (seed + 0.5) / 2**32

    def normal():
        return math.sqrt(-2 * math.log(uniform())) * math.cos(2 * math.pi * uniform())

    weights = np.array([[normal(), normal(), normal() * 0.15] for _ in range(8)])
    a, b, c = weights.T
    bias = 0.0
    scale = 0.7
    offset = -1.2
    bins = -4 + np.arange(81) / 10

    def classify(x):
        return 1 / (1 + np.exp(-(bias + np.tanh(np.asarray(x)[..., None] * a + b) @ c)))

    def generate(z):
        return 4 * np.tanh((scale * z + offset) / 4)

    def snapshot():
        density = np.zeros_like(bins)
        interior = np.abs(bins) < 4
        ratios = bins[interior] / 4
        latent = (4 * np.arctanh(ratios) - offset) / scale
        density[interior] = np.exp(-0.5 * latent**2) / (
            scale * (1 - ratios**2) * np.sqrt(2 * np.pi)
        )
        return {"generated": density.round(8).tolist(), "detector": classify(bins).round(8).tolist()}

    states = [snapshot()]
    for _ in range(119):
        for i in range(64):
            real = i % 2 == 0
            x = 0.8 + 0.7 * normal() if real else generate(normal())
            error = classify(x) - int(real)
            h = np.tanh(a * x + b)
            derivative = error * c * (1 - h**2)
            bias -= 0.025 * error
            a -= 0.025 * derivative * x
            b -= 0.025 * derivative
            c -= 0.025 * error * h
        z = np.array([normal() for _ in range(64)])
        x = generate(z)
        h = np.tanh(x[:, None] * a + b)
        slope = (1 - h**2) @ (c * a)
        gradient = (classify(x) - 1) * slope * (1 - (x / 4)**2)
        offset -= 0.075 * gradient.mean()
        scale = float(np.clip(scale - 0.075 * (gradient * z).mean(), 0.12, 2))
        states.append(snapshot())
    return states


if __name__ == "__main__":
    out = Path(__file__).resolve().parents[1] / "public/toy/trajectory.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(record(), separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8")
