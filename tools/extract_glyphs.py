"""Paper assets for the S1 card and the S2 ink warp (HANDOFF §4.7), via PyMuPDF.

    python tools/extract_glyphs.py assets/paper.pdf [--out public/paper]

Writes:
  page1.png        page 1 rendered at >=2480 px wide
  page1_noink.png  same, every exported glyph's box painted with the page's paper colour
                   (figures, images and math stay)
  glyphs.json      [{c, x, y, w, h}] normalised 0-1 page coords, reading order, capped at 6000
  vocab.json       {"words": 300 most frequent words, "keywords": [...]}
Logs counts and any page it could not parse.
"""

from __future__ import annotations

import argparse
import collections
import json
import re
import sys
from pathlib import Path

import pymupdf
from PIL import Image, ImageDraw

MIN_WIDTH_PX = 2480
GLYPH_CAP = 6000
VOCAB_SIZE = 300
KEYWORDS = [
    "generator", "discriminator", "adversarial", "latent", "style", "FID",
    "GAN", "StyleGAN", "mapping", "modulation", "demodulation", "normalization",
    "regularization", "synthesis", "progressive", "artifacts", "path", "quality",
]
MATH_FONT = re.compile(r"CMMI|CMSY|CMEX|MSBM|MSAM|Math|Symbol|rsfs|esint", re.I)
STOPWORDS = set(
    "the and for with that this from are was were which these those their have has had been "
    "not but can our its into also than then such each more most other some when where while "
    "both only over very may use used using all any one two three per via between however "
    "they them there here what who how why will would should could does did done".split()
)


def inside(r: pymupdf.Rect, boxes: list[pymupdf.Rect]) -> bool:
    c = (r.tl + r.br) / 2
    return any(c in b for b in boxes)


def figure_boxes(page: pymupdf.Page) -> list[pymupdf.Rect]:
    """Regions whose text belongs to a figure (images + clustered vector drawings)."""
    boxes = [pymupdf.Rect(i["bbox"]) for i in page.get_image_info()]
    # Filled rectangles are text backgrounds (callouts, table rows), not figures.
    drawings = [
        d
        for d in page.get_drawings()
        if not (d.get("fill") is not None and all(it[0] in ("re", "qu") for it in d["items"]))
    ]
    try:
        boxes += [r for r in page.cluster_drawings(drawings=drawings) if r.width > 40 and r.height > 40]
    except Exception:  # older PyMuPDF / odd drawings
        pass
    return boxes


def ordered_blocks(blocks: list[dict], page_w: float) -> list[dict]:
    """Reading order for 1- or 2-column pages: full-width blocks split the page into bands;
    inside a band, left column top-to-bottom, then right column."""
    mid = page_w / 2
    text_blocks = [b for b in blocks if b.get("type") == 0]
    spans = lambda b: b["bbox"][0] < mid - 10 and b["bbox"][2] > mid + 10  # noqa: E731
    full = sorted([b for b in text_blocks if spans(b)], key=lambda b: b["bbox"][1])
    cols = [b for b in text_blocks if not spans(b)]
    out: list[dict] = []
    cuts = [b["bbox"][1] for b in full] + [float("inf")]
    prev = float("-inf")
    for i, cut in enumerate(cuts):
        band = [b for b in cols if prev <= b["bbox"][1] < cut]
        left = sorted([b for b in band if b["bbox"][0] < mid], key=lambda b: b["bbox"][1])
        right = sorted([b for b in band if b["bbox"][0] >= mid], key=lambda b: b["bbox"][1])
        out += left + right
        if i < len(full):
            out.append(full[i])
        prev = cut
    return out


def local_colour(img: Image.Image, r: pymupdf.Rect, zoom: float) -> tuple[int, int, int]:
    """Background colour around a text run: median of a ring just outside its box."""
    x0, y0 = max(0, int((r.x0 - 2) * zoom)), max(0, int((r.y0 - 2) * zoom))
    x1, y1 = min(img.width - 1, int((r.x1 + 2) * zoom)), min(img.height - 1, int((r.y1 + 2) * zoom))
    px = img.load()
    assert px is not None
    ring = [px[x, y0] for x in range(x0, x1 + 1)] + [px[x, y1] for x in range(x0, x1 + 1)]
    ring += [px[x0, y] for y in range(y0, y1 + 1)] + [px[x1, y] for y in range(y0, y1 + 1)]
    return tuple(sorted(c[i] for c in ring)[len(ring) // 2] for i in range(3))  # type: ignore[return-value]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("pdf")
    ap.add_argument("--out", default="public/paper")
    args = ap.parse_args()

    pdf = Path(args.pdf)
    if not pdf.exists():
        print(f"error: {pdf} not found", file=sys.stderr)
        return 1
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    doc = pymupdf.open(pdf)
    page = doc[0]
    pw, ph = page.rect.width, page.rect.height

    # --- page1.png ---
    zoom = max(2.0, MIN_WIDTH_PX / pw)
    pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
    pix.save(out / "page1.png")
    img = Image.open(out / "page1.png").convert("RGB")
    print(f"page1.png        {img.width}x{img.height} (zoom {zoom:.2f})")

    # --- glyphs (reading order) ---
    figs = figure_boxes(page)
    raw = page.get_text("rawdict", flags=pymupdf.TEXT_PRESERVE_WHITESPACE)
    glyphs: list[dict] = []
    boxes: list[pymupdf.Rect] = []
    runs: list[pymupdf.Rect] = []  # the span box each glyph belongs to (for its background colour)
    skipped_math = skipped_fig = 0
    for block in ordered_blocks(raw["blocks"], pw):
        for line in block["lines"]:
            for span in line["spans"]:
                math = bool(MATH_FONT.search(span.get("font", "")))
                run = pymupdf.Rect(span["bbox"])
                for ch in span["chars"]:
                    c = ch["c"]
                    if not c.strip():
                        continue
                    r = pymupdf.Rect(ch["bbox"])
                    if r.is_empty or r.width <= 0 or r.height <= 0:
                        continue
                    if math:
                        skipped_math += 1
                        continue
                    if inside(r, figs):
                        skipped_fig += 1
                        continue
                    glyphs.append(
                        {
                            "c": c,
                            "x": round(r.x0 / pw, 5),
                            "y": round(r.y0 / ph, 5),
                            "w": round(r.width / pw, 5),
                            "h": round(r.height / ph, 5),
                        }
                    )
                    boxes.append(r)
                    runs.append(run)
    total = len(glyphs)
    if total > GLYPH_CAP:
        print(f"warning: {total} glyphs, capped to {GLYPH_CAP}; the rest stay printed on page1_noink.png")
        glyphs, boxes, runs = glyphs[:GLYPH_CAP], boxes[:GLYPH_CAP], runs[:GLYPH_CAP]
    (out / "glyphs.json").write_text(json.dumps(glyphs, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"glyphs.json      {len(glyphs)} glyphs (skipped: {skipped_math} math, {skipped_fig} in figures)")

    # --- page1_noink.png: paint exported glyph boxes in the local paper colour ---
    noink = img.copy()
    d = ImageDraw.Draw(noink)
    pad = 0.6  # pt, covers antialiasing
    cache: dict[tuple[float, float, float, float], tuple[int, int, int]] = {}
    for r, run in zip(boxes, runs):
        key = tuple(run)
        if key not in cache:
            cache[key] = local_colour(img, run, zoom)
        d.rectangle(
            [(r.x0 - pad) * zoom, (r.y0 - pad) * zoom, (r.x1 + pad) * zoom, (r.y1 + pad) * zoom],
            fill=cache[key],
        )
    noink.save(out / "page1_noink.png")
    print(f"page1_noink.png  {len(boxes)} boxes painted ({len(cache)} text runs)")

    # --- vocab.json (whole paper) ---
    counts: collections.Counter[str] = collections.Counter()
    text_all = []
    failed = []
    for i, p in enumerate(doc):
        try:
            t = p.get_text("text")
        except Exception as e:  # report and continue
            failed.append((i + 1, str(e)))
            continue
        text_all.append(t)
        for w in re.findall(r"[A-Za-z][A-Za-z\-]{2,}", t):
            lw = w.lower().strip("-")
            if len(lw) >= 3 and lw not in STOPWORDS:
                counts[lw] += 1
    words = [w for w, _ in counts.most_common(VOCAB_SIZE)]
    joined = "\n".join(text_all).lower()
    keywords = [k for k in KEYWORDS if k.lower() in joined]
    (out / "vocab.json").write_text(json.dumps({"words": words, "keywords": keywords}, indent=1), encoding="utf-8")
    print(f"vocab.json       {len(words)} words, {len(keywords)} keywords; pages {doc.page_count}")
    for pg, err in failed:
        print(f"warning: could not parse page {pg}: {err}")
    if not failed:
        print("all pages parsed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
