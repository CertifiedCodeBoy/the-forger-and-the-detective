# HANDOFF ADDENDUM 01 — "The Forger & The Detective"

**Read this after `docs/HANDOFF.md`.** It adds facts and decisions made after that file was written. Where the two disagree, **this file wins**. Do not rewrite HANDOFF.md; apply this on top. Do only the current checkpoint, then stop (rule in CLAUDE.md).

---

## A. What this adds (the whole list)

1. New opening: reuse the existing falling-paper study in `motion/paper-flight/` (§C).
2. Verified facts about both papers: dates, venues, ids, what each claims (§B).
3. The diffusion question: how the talk handles "these papers are old, diffusion replaced GANs" (§D).
4. Exact copy changes and two wording fixes (§E).
5. Where the paper PDFs live (§F).
6. What changes per checkpoint (§G).
7. Scope fence (§H).

---

## B. Verified paper facts (use these; do not trust memory)

| | Paper A, Ahmed presents | Paper B, classmate presents |
|---|---|---|
| Title | Analyzing and Improving the Image Quality of StyleGAN (StyleGAN2) | CNN-generated images are surprisingly easy to spot… for now |
| Authors | Karras, Laine, Aittala, Hellsten, Lehtinen, Aila (NVIDIA; Lehtinen also Aalto) | Sheng-Yu Wang, Oliver Wang, Richard Zhang, Andrew Owens, Alexei A. Efros (UC Berkeley, Adobe Research, Univ. of Michigan) |
| arXiv | 1912.04958 | 1912.11035 |
| First on arXiv | 3 Dec 2019 (v2: 23 Mar 2020) | 23 Dec 2019 (v2: 4 Apr 2020) |
| Venue | CVPR 2020 | CVPR 2020, **oral** (June 2020) |
| Core claim | Redesigns generator normalization (weight demodulation), revisits progressive growing, adds path length regularization; the generator also becomes easier to invert, so a generated image can be **attributed to a particular network** | A standard classifier trained on **one** CNN generator (ProGAN) generalizes surprisingly well to unseen CNN architectures, datasets and training methods, with careful pre/post-processing and augmentation; 11 generators tested; includes the "just released StyleGAN2" |

Link between the two papers: they are three weeks apart, and Paper B tested Paper A's forger. Use it as the handoff line (§E).

Do not state anything about the papers that is not in this table or in the PDFs. If a slide needs a number (FID, accuracy), it comes from the PDF into `src/copy/results.ts`; until supplied the slide shows "—".

---

## C. Opening: reuse `motion/paper-flight/` (details are in HANDOFF §4.7a, already on disk; do these steps in order)

1. Read `motion/paper-flight/README_original.md`, `studio/prepare.py`, `studio/build_scene.py`, `studio/check_scene.py`, `presentation/scene.js`, `presentation/story.js`. Open `presentation/Opening preview.jpg` to see the target look.
2. It was built for a different paper. Only **code** was copied; generated assets (`page.png`, `score.js`, `textures.js`, fibers/macro) are intentionally missing. Regenerate them from `assets/paper.pdf` (StyleGAN2).
3. In `prepare.py`: change `PDF`, the RNG seed and the glyph-count assertion. **Replace hard-coded page geometry** (release origin `(177,281)`, drift target `.42157,.37582`, `CAMERA` focus rows for title and abstract) with values computed from the PDF's text blocks via PyMuPDF. Assert page size 612×792 pt. Verify title legible at frame 224 and abstract at 288.
4. Rebuild the Blender scene and run `check_scene.py` (Blender on this PC: `E:/programs/blender-5.1.1-windows-x64/blender-5.1.1-windows-x64/blender.exe`; commands in the original README). Nothing renders to video yet.
5. Port to the app's `Stage` as a `PaperFlight` layer reading the same score; maths unchanged. 24 fps score frames map to seconds, never the reverse.
6. Scenes: S0 title (opening; the original HTML question and typed answer are **dropped**), S1 = frames 91–306 in two steps (fall/land/turn to title; follow column to abstract hold, with title/authors/venue/year and one "why it matters" line pulled from the PDF), S2 = frames 307–374 glyph peel + ambient tunnel, then the short fiber macro, then ~1.2 s pull-back to a flat blank sheet, then noise → face resolve (HANDOFF §4.7 timeline from t=7.4).
7. Look upgrades (exactly these seven, each independently switchable in the `D` panel, each shown by screenshot/clip at CP2): motion blur on the fall; paper rim + bend sheen; contact shadow tuned; ambient word tunnel with key terms larger in accent colors; fake depth of field; grain on the blank sheet; auto-framing from the PDF. Anything else → ask Ahmed first.

---

## D. The diffusion question (decision: it strengthens the talk; no new scenes)

Facts (all from published work; cite in the Q&A notes and the S8 footnote, never in templated narration):
- Diffusion models overtook GANs as the state of the art in image synthesis (Dhariwal & Nichol, "Diffusion Models Beat GANs on Image Synthesis", 2021, arXiv 2105.05233). StyleGAN2 is still used in some fields; it is no longer the frontier.
- GAN-trained detectors often fail on diffusion images: Ricker, Damm, Holz, Fischer, "Towards the Detection of Diffusion Model Deepfakes" (arXiv 2210.14571): GAN detectors cannot reliably tell real from diffusion images, but retraining them on diffusion images allows almost perfect detection. Bernabeu-Pérez et al. 2024 (arXiv 2409.14128) agree that GAN-focused detectors often fail on modern diffusion content.
- Paper B's claim covers **CNN generators**. Its title ends "for now". It makes no claim about diffusion. Never say Paper B "fails" or "is wrong".

How the talk uses it:
- Our demo's unseen generator is diffusion (required in HANDOFF §6.1). That is exactly the test the later work ran, so the plan already answers "isn't this outdated?". Do not change the experiment.
- Our numbers are ours, from a small experiment. They may differ from the literature. Narration stays templated from `manifest.json` metrics; report honestly either way.
- No new slide. Add the copy in §E only.

---

## E. Copy changes (put all strings in `src/copy/en.ts`; no hard-coded text in scenes)

1. **S1 info lines** (from the PDF): authors, "NVIDIA", "CVPR 2020", "arXiv, Dec 2019".
2. **S3d card 4 / glossary wording fix:** the final StyleGAN2 abstract says path length regularization makes the generator easier to invert, which makes it possible to reliably **attribute** a generated image to a particular network. Use "attribute", not "detect" (the v1 wording).
3. **S4 handoff line before the ink flood** (replace or extend "It fools the detective it trained with."): keep that line, then one more click-free caption: "Three weeks later, Wang et al. tested it." Then the existing "…who catches it in the wild?".
4. **S5 title card (Part B):** "Wang et al., CVPR 2020 (oral)" + arXiv 1912.11035.
5. **S6 last line (Part B), static text:** "These detectors were built for CNN generators. Newer generators work differently: diffusion." Then straight into the demo.
6. **S8 wrap, footnote (small, ≥18 px):** "Later work: Ricker et al. 2022 (arXiv 2210.14571); Bernabeu-Pérez et al. 2024 (arXiv 2409.14128)."
7. **Appendix B Q&A additions** (presenter notes only, no slide):
   - *Aren't these papers outdated?* They are the classic baselines (Dec 2019, CVPR 2020). Diffusion models now lead image synthesis, StyleGAN2 is still used in some fields, and GAN-trained detectors often miss diffusion images. Our demo tests exactly that gap.
   - *Does Wang et al. say detectors always work?* No: it shows generalization across CNN generators is possible with augmentation, and the title says "for now".
   - *Why were the two papers a pair?* Three weeks apart; Paper B tested StyleGAN2.

---

## F. Files and paths

- `docs/papers/stylegan2_1912.04958.pdf` and `docs/papers/wang2020_cnn_generated_images_1912.11035.pdf`. Ahmed is placing them there; **check they exist at CP0**. If missing, tell Ahmed and wait; do not generate or substitute other files.
- `assets/paper.pdf` = copy of the StyleGAN2 PDF (this is what `prepare.py` reads).
- `docs/Ahmed_Guide.pdf` and `docs/Teammate_Guide.pdf` are human guides; not app inputs.
- `motion/paper-flight/` = reused code (§C). `Paper Flight (DexWM reference).blend` is a reference only; do not edit it, do not ship it.

---

## G. Checkpoint changes

- **CP0:** confirm §F files exist. Confirm you read §C step 1 files. Ask nothing new beyond HANDOFF §2.
- **CP1:** `prepare.py` runs on StyleGAN2 with PDF-derived geometry; glyph count logged; `check_scene.py` passes; all strings from §E are in `en.ts`.
- **CP2:** S1 fall/land/turn/abstract hold works in the app; the seven upgrades each shown; no jump from S1 step 3 into S2; fps rules as in HANDOFF §8.
- **CP3:** S4 caption (§E3) present; no scene text below 18 px.
- **CP4:** S5, S6, S8 strings (§E4–E6) present; Q&A notes (§E7) present in presenter data.
- **CP5:** unchanged.

---

## H. Scope fence

- No new scenes, no extra experiment arms, no new generators beyond HANDOFF §6.1.
- No Blender render to video unless Ahmed asks (HANDOFF cut-list #5; the webm fallback is rendered only at CP5).
- No network at runtime; no CDN.
- Git: commit under Ahmed's identity only; no Co-Authored-By or any AI attribution line; do not touch git config.
- Anything that "would also be nice" → flag it to Ahmed before doing it.
