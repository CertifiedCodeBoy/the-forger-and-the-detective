from pathlib import Path
import pymupdf as pdf

root = Path(__file__).resolve().parents[1]
papers = root / "docs/papers"
out = root / "public/paper"
for source, page, box, name in (
    ("stylegan2_1912.04958.pdf", 2, (48, 65, 548, 275), "stylegan-architecture"),
    ("wang2020_cnn_generated_images_1912.11035.pdf", 0, (47, 98, 550, 192), "detector-title"),
    ("wang2020_cnn_generated_images_1912.11035.pdf", 3, (48, 71, 549, 225), "detector-generalization"),
    ("wang2020_cnn_generated_images_1912.11035.pdf", 5, (49, 68, 548, 324), "detector-robustness"),
    ("wang2020_cnn_generated_images_1912.11035.pdf", 6, (48, 322, 548, 434), "detector-frequency"),
):
    with pdf.open(papers / source) as document:
        document[page].get_pixmap(matrix=pdf.Matrix(3, 3), clip=pdf.Rect(box)).save(out / f"{name}.png")
