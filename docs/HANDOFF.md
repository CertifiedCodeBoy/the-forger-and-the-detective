# HANDOFF — "The Forger & The Detective"
GAN × deepfake detection: a web presentation app + a live-feeling demo dashboard, for an Advanced AI module.

**Addressed to: the implementing agent.** Owner: Ahmed. This file is the single source of truth. It replaces the earlier `plan.md` (deleted; same design, now agent-ready, with acceptance criteria). It lives at `docs/HANDOFF.md` in the project root `E:\Project\Advanced AI`. If this file is silent on something that changes the result, **ask; do not improvise.**

---

## 0. 30-SECOND BRIEF

- **What:** one Vite + React + TypeScript app that (a) *is* the presentation (scenes, a 3D "ink warp" transition, a dark forensics HUD) and (b) contains the demo dashboard "Catch the Fake".
- **Thesis (repeat in the copy 3×):** *A GAN trains a detective alongside its forger. The real world doesn't — it meets forgers it has never seen.*
- **Structure:** Part A (Ahmed presents) the forger = StyleGAN2 paper → Part B (the classmate presents) the detective = Wang et al. 2020 → Demo (both present).
- **Ahmed builds everything:** the presentation app, the demo dashboard, the experiment (data, detectors, results) and the Part B slides. The classmate only presents; he builds nothing and touches no code.
- **Two work streams, one contract:** the app and the experiment meet at `public/demo/manifest.json` (§6.2). Build the app on a mock manifest; the real one replaces it with no code change. The experiment (Colab) has the longest wall-clock time, so it starts first (§9).
- **You work in checkpoints (§8) and STOP at each one.** No work past the current checkpoint.

---

## 1. WORKING RULES (non-negotiable)

1. **Spec authority.** This file wins. Silent + result-changing → ask. Silent + trivial → pick the simplest option and note it in the checkpoint report.
2. **Checkpoint stops are mandatory.** After each checkpoint, stop and send the report (format below). Do not start the next checkpoint until the user says go.
3. **Scope control.** Never build anything on the cut list (§10) unless the user asks. If you think something outside the spec is needed, say so *before* building it.
4. **Offline-first.** No CDN, no runtime network calls, fonts self-hosted (`@fontsource/*` packages are fine). The built app must run with Wi-Fi off via `npm run preview` or any static server.
5. **No invented numbers.** UI numbers come from `manifest.json` or `src/copy/results.ts`. Paper results (FID, etc.) are filled by the user from the PDF. If missing, render `—` and a visible `TODO_FROM_PDF` in debug mode. Never type a figure from memory.
6. **Synthetic faces only.** No real person's photo is edited or deepfaked. Real images appear only as dataset samples from a properly licensed face dataset; record source and license in `DATA.md`.
7. **Git.** Commits carry **only the user's own git identity**. Do **not** add `Co-Authored-By`, "Generated with …", session links, or any AI attribution to commit messages or PR descriptions. Do not change `git config`. Small commits, imperative messages (`add glyph extractor`). Work on a feature branch; merge to `main` only at checkpoints, with the user's go.
8. **Credits.** The title/wrap slides show only the names in `src/copy/credits.ts`, which the user fills. Don't invent or add any other names.
9. **Single owner.** Ahmed owns every file in the repo and does all the building. Nothing in this project is delegated to the classmate.
10. **Quality gate before every checkpoint report:** `npm run typecheck` and `npm run lint` pass, no console errors/warnings, `npm run build` succeeds.
11. **Communication.** Terse. No preamble, no recap of steps. Report what's done, how to run it, what to test, what's broken.
12. **Ask-before list:** deleting files, adding any dependency not named in §4.1, changing the folder layout, changing any token in §4.4.

**Checkpoint report format (use exactly):**
```
CP<n> DONE
run:    <exact commands>
test:   <numbered checklist the user can tick, 5–10 items>
known:  <limits / things that look wrong on purpose / skipped>
asks:   <anything that needs a decision>
next:   <what CP<n+1> will cover>
```

**Create `CLAUDE.md` (and a copy named `AGENTS.md`) at repo root with exactly this:**
```
# Rules
- docs/HANDOFF.md is the spec. Don't improvise outside it. If silent and it matters, ask.
- Work in checkpoints (HANDOFF §8). Do only the current checkpoint, then STOP and send the report.
- Never build cut-list items (HANDOFF §10) unless the user asks.
- Offline only: no CDN, self-hosted fonts.
- UI numbers come from manifest.json / src/copy/results.ts. Never invent or hardcode results.
- Git: commit under the user's own identity only. No Co-Authored-By or AI attribution lines. Don't touch git config.
- Terse replies. Flag scope creep before doing it.
```

---

## 2. OPEN ITEMS — ask the user ONCE, in a single short message, at session start

Skip any item the user's kickoff prompt already answers. Defaults in brackets are used if the user says "defaults".

| # | Question | Default |
|---|---|---|
| O1 | Slot length? (There is **no fixed deadline**; the work runs in phases, §9.) | 20 min talk + Q&A |
| O2 | Paper A and Paper B? | A = StyleGAN2 (Karras et al., CVPR 2020) with a 2-min Goodfellow 2014 recap; B = Wang et al., "CNN-generated images are surprisingly easy to spot… for now" (CVPR 2020) |
| O3 | Slide language? | English (`src/copy/en.ts`); French file only if asked |
| O4 | Presenting machine, browser, projector resolution? | Laptop, Chrome, 1920×1080 |
| O5 | Names for title/wrap slides? | **no default — ask** |

There is **no deadline**: work in phases (§9). Each phase ends at its checkpoint, and the next phase starts only after the user approves. If the user later gives a date, re-plan the remaining phases and tell them what moves onto the cut list (§10).

---

## 3. PRODUCT

### 3.1 Runtime (default 20 min)
| Time | Scene | Presenter | Beat |
|---|---|---|---|
| 0:00–0:30 | S0 Title | both | "The Forger & The Detective" |
| 0:30–1:00 | S1 Paper A card | Ahmed | the paper, flat on white |
| 1:00–1:15 | **S2 Ink Warp + Resolve** | Ahmed | the hook (§5.7) |
| 1:15–7:00 | S3 How GANs work | Ahmed | forger vs detective → minimax → 1D toy → StyleGAN2 → results |
| 7:00–7:30 | S4 Handoff | both | "who catches it?" ink floods dark |
| 7:30–13:30 | S5–S6 Paper B | classmate | detector, generalization, augmentation |
| 13:30–18:30 | S7 DEMO "Catch the Fake" | both | dashboard |
| 18:30–19:30 | S8 Wrap | both | findings, limits, ethics |
| 19:30+ | S9 Q&A | both | Appendix B |

### 3.1b Framing note (keep the story honest)
Wang et al. (CVPR 2020) show a detector trained on ONE generator (ProGAN) **can** generalize to many other CNN generators when trained carefully (data augmentation, diverse data). Our story is therefore **"how far does that stretch?"** — the unseen test uses a newer family (diffusion), and the baseline-vs-augmented comparison mirrors the paper's own finding. Never write copy that says detectors "always fail". Narration is templated from the measured results either way.

### 3.2 Two acts
- **Act I (paper):** white stage, serif, ink. S0–S3.
- **Act II (forensics):** dark HUD. S4 handoff → end. The ink flood at S4 is the second "wow".

---

## 4. PRESENTATION APP

### 4.1 Stack and tree
Vite + React 18 + TypeScript (strict). three.js (vanilla, inside one `Stage` class; **no** react-three-fiber). GSAP for timelines. `lil-gui` (dev/debug only). `zod` for manifest validation. `@fontsource/newsreader`, `@fontsource/ibm-plex-mono`, `@fontsource/inter`. Nothing else without asking.

```
Advanced AI/                        (project root: E:\Project\Advanced AI)
  CLAUDE.md  AGENTS.md  DATA.md
  docs/  HANDOFF.md  Teammate_Guide.pdf  Ahmed_Guide.pdf
         papers/  stylegan2_1912.04958.pdf  wang2020_cnn_generated_images_1912.11035.pdf
  motion/paper-flight/             (existing falling-paper study, copied in; see §4.7a)
  assets/paper.pdf                 (copy of docs/papers/stylegan2_*.pdf; Paper A)
  public/
    fonts/  paper/  demo/  toy/  video/
  src/
    engine/   stage.ts  sceneManager.ts  keys.ts  notesChannel.ts  clock.ts
    fx/       fx.config.ts  inkWarp.ts  resolve.ts  inkFlood.ts  glitch.ts  shaders/*.glsl
    scenes/   s00_title.tsx  s01_paperA.tsx  s02_warp.tsx  s03a..e_*.tsx  s04_handoff.tsx
              s07_demo.tsx  s08_wrap.tsx
              paperB/    s05_paperB.tsx  s06_*.tsx
    demo/     DemoDashboard.tsx  store.ts  schema.ts  mock.ts  gauge.tsx  tile.tsx
    copy/     en.ts  results.ts  credits.ts
    ui/       Hud.tsx  Timer.tsx  Letterbox.tsx
  tools/      extract_glyphs.py  make_mock_manifest.py  make_toy_trajectory.py  export_manifest.py
  colab/      detector notebooks (§6.1)
```

### 4.2 Stage
- Fixed **1920×1080** design canvas, uniformly scaled to fit, letterboxed with `--bg`. One persistent WebGL canvas behind DOM overlays (`z-index:0`); DOM slides above.
- Scene contract:
```ts
interface Scene {
  id: string; steps: number;
  enter(ctx: Ctx): void; exit(ctx: Ctx): void;
  onStep(n: number, dir: 1 | -1, ctx: Ctx): void;
  skipToEnd(ctx: Ctx): void;      // Shift+→
  notes: string;
}
```
- Going **back** never plays an animation in reverse: it snaps to the previous step's end state (≤120ms crossfade).

### 4.3 Controls
| Key | Action |
|---|---|
| `→` `Space` `PageDown` | next step |
| `←` `PageUp` | previous step (snap) |
| `Shift+→` | finish the running animation instantly |
| `F` | fullscreen (needs a user gesture) |
| `B` or `.` | black screen (many clickers send `.`) |
| `W` | white screen |
| `G` | scene grid overview, click to jump |
| `R` | restart current scene |
| `T` | toggle timer (green > 2 min left, amber < 2, `--fake` when over) |
| `D` | debug: fps, scene, step, t + knob GUI |
| `N` | presenter-notes window via `BroadcastChannel` (**cut-list #4**, don't build unless asked) |

Demo-only keys (active only in S7): `1 2 3 4`, `H`. Cursor hides after 1.5s idle. Nothing requires the mouse.

URL flags: `?warp=realtime|video` · `?lowfx=1` · `?calm=1` · `?record=1` · `?toy=live` · any knob like `?warp.speedMax=30`.

### 4.4 Visual system

**Tokens** (identical names in both acts):
| Token | Act I | Act II |
|---|---|---|
| `--bg` | `#FFFFFF` | `#07090D` |
| `--paper` | `#F7F4EC` | — |
| `--panel` | — | `#0D1117` |
| `--border` | `#E4E0D6` | `#1B2430` |
| `--text` | `#121212` | `#E6EDF3` |
| `--muted` | `#6B6B6B` | `#7D8A99` |
| `--real` | `#1F4FD8` | `#38E1FF` |
| `--fake` | `#E4572E` | `#FF3D81` |
| `--warn` | `#C98A00` | `#FFB020` |

Pure `#FFFFFF` only on the stage during the transition ("space"). Cards use `--paper` so projectors don't blow out.

**Type:** Act I Newsreader 400/600. HUD/captions/numbers IBM Plex Mono 400/500, `font-variant-numeric: tabular-nums`. Act II labels Inter 500/600. Scale (px @1080p): 96 / 56 / 34 / 24 / 18 / 14. Nothing below 18 on slides; 14 only for HUD micro-labels.

### 4.5 Motion rules
| Rule | Value |
|---|---|
| Default ease | `cubic-bezier(.22,1,.36,1)` |
| Enter / exit | 480ms / 280ms |
| In-scene step | 360ms, translateY 24px + opacity |
| Word stagger | 28ms/word (hero lines only); per-char 12ms, max one line per scene |
| Animate | `transform` and `opacity` only. Never width/height/top/left |
| Max animated DOM nodes at once | 40 |
| Counters | 900ms easeOutCubic |
| Verdict flash | scale 1→1.04→1 in 120ms; glow ring 600ms |
| Glitch | 240ms, RGB split ±4px, `steps(3)`, **only S4/S5** |
| Reduced motion (`prefers-reduced-motion` or `?calm=1`) | warp → 600ms crossfade; no glitch; no sway |
| Frame budget | 60fps on integrated GPU @1080p |

### 4.6 Scenes (A side)

**S0 Title.** White stage. Title Newsreader 600 96px, tracking −0.02em. Words enter with 28ms stagger, translateY 24→0, opacity 0→1, 480ms. Under it: names from `credits.ts` + module + date, Plex Mono 18px, `--muted`. Idle: ~40 faint letters (opacity .08) drifting. Step 1: title exits up 40px + fade 280ms → S1.

**S1 Paper A — the falling sheet (from `motion/paper-flight`, §4.7a).** Replaces the static card. Same white stage as S0.
- Step 1 (click): the page falls in, swings, turns its edge and lands (score frames 1–180), then the camera turns and approaches the title (181–224). Ends on the title composition. About 9 s; `Shift+→` finishes it.
- Step 2 (click): camera follows the left column to the abstract (225–288, reading hold; the hold can last forever). Title/authors/venue/year + one line "why it matters" appear beside it, **text pulled from the PDF**, not from memory.
- Step 3 (click): S2 begins from this exact framing (no jump).

**S2 Ink Warp + Resolve.** §4.7 (built on §4.7a).

**S3 How GANs work (5 beats, one click each unless noted):**
- **3a Forger vs Detective.** Polaroid (end of S2) sits left, labelled `G(z)`. A "REAL" photo enters right. Between them a magnifier glyph = D. Caption: "G wants to fool D. D wants to catch G." Generator = `--fake`, Discriminator = `--real`.
- **3b The game.** `min_G max_D V(D,G) = E_x[log D(x)] + E_z[log(1 − D(G(z)))]`. Highlight term by term: term 1 (D sees real → wants 1), term 2 (D sees fake → wants 0; G wants the opposite). Highlight = underline draws left→right in 320ms + color to accent.
- **3c 1D toy GAN.** Canvas 1100×520. Target Gaussian (dashed grey), generator distribution (`--fake`), discriminator curve (`--real`), z→x mapping arrows underneath (Goodfellow 2014 Fig. 1 style). `Space` = one step batch (animate 600ms); hold = run. Default: **replay** `public/toy/trajectory.json` (produced by `tools/make_toy_trajectory.py`, numpy, fixed seed, ~120 recorded steps). `?toy=live` = tiny JS training loop (G affine+tanh, D 2-layer MLP). Replay is the on-stage default (deterministic).
- **3d StyleGAN2 in 4 cards:** (1) mapping network z→w, (2) per-layer style modulation, (3) weight demodulation replaces AdaIN → removes "droplet" artifacts, (4) path-length regularization + no progressive growing. Animated block diagram, one-line labels, no paragraphs.
- **3e Results.** FID figures + one figure **cropped from the PDF**. Numbers from `results.ts` (user-supplied; see rule 5).

**S4 Handoff.** Last line on white: "It fools the detective it trained with." Click → "…who catches it in the wild?" Ink flood: circular mask grows from the click point, fill `#07090D`, 900ms, `cubic-bezier(.7,0,.2,1)`. Act II content fades in at 600ms. One glitch burst (240ms) on the S5 title.

**S8 Wrap.** Three findings **filled from the real manifest** (templated), one limitation line, one ethics line ("All faces shown are synthetic; no real person's photo was altered."), "Thank you / Questions", credits from `credits.ts`.

### 4.7a Base: `motion/paper-flight` (read this first; it overrides the from-scratch details in §4.7 where they conflict)

Ahmed already built the opening for another paper: a sheet falls and lands, the camera turns and focuses on it, the page's real printed glyphs peel off and the camera flies between them, then it dives into the paper fibers. It runs in two places from **one shared score** (`SHOT`: camera rows, sheet rows, `cameraTurn`, per-glyph ink flight): a Blender scene (`studio/build_scene.py`) and a WebGL rehearsal (`presentation/scene.js` + `story.js`). Reuse it; do not redesign the maths. Read `motion/paper-flight/README_original.md` and the three files in `studio/` before touching anything. `Opening preview.jpg` shows the look; `Paper Flight (DexWM reference).blend` is the Blender reference (open in its own Blender instance).

**Source paper was a different one.** Everything that depends on the page must be regenerated for StyleGAN2 (`assets/paper.pdf`):
1. In `studio/prepare.py`: change `PDF`, the `random.Random(...)` seed, and the glyph-count assertion (log the new count; it must match the PDF's non-whitespace glyph count).
2. **Remove the hard-coded page geometry** and compute it from the PDF with PyMuPDF text blocks: the glyph release origin (currently `(177,281)`), the drift/shadow target (`.42157, .37582`), and the `CAMERA` focus rows for title and abstract. Page size is assumed 612×792 pt; assert it. The two-column CVPR layout is the same family, so the camera logic should carry over; **verify every keyframe visually** (title legible at 224, abstract legible at 288).
3. Regenerate `presentation/assets/*` (page.png, score.js, textures.js, macro/fibers) by running the commands in the original README (Blender path on this PC: `E:/programs/blender-5.1.1-windows-x64/blender-5.1.1-windows-x64/blender.exe`). Existing generated assets from the other paper are intentionally **not** copied in.

**Port into the app.** The app's `Stage` (three.js) hosts a `PaperFlight` layer that reads the same `SHOT` score and reproduces `scene.js` (sheet curl, camera interpolation, instanced glyph flight, shadow). Keep `tools/prepare` + Blender as the **offline renderer** for a `.webm` fallback (replaces Appendix A's from-scratch plan, cut-list #5 becomes "render the webm"). Frame↔time: 24 fps score frames; the app maps frames to seconds, never the reverse.

**Edits to the sequence (required):**
| Score frames | Original | Here |
|---|---|---|
| 1–90 | HTML question + typed answer | **Dropped.** S0 title is the opening. Sheet is already suspended when S1 starts. |
| 91–224 | fall, land, turn to title | keep (S1 step 1) |
| 225–306 | follow column, abstract hold | keep (S1 step 2 hold) |
| 307–374 | glyph peel + flight | keep (S2), then add the ambient tunnel (§4.7) |
| 375–424 | fiber dive, hold | keep as a short macro, then **pull back** to flat-on blank sheet (new keys, ~1.2 s) |
| after | end event `paperstory:end` | **noise → face resolve** (§4.7 timeline from t=7.4) |

**Look upgrades (required; "make it look better"). Build these, nothing else, and send a screenshot or clip per item at CP2:**
1. Velocity-based motion blur on the falling sheet (shader, subtle; off with `?lowfx`).
2. Paper rim and bend response: thin edge highlight plus a soft specular sheen that moves as the sheet curls.
3. Contact shadow that sharpens as the lowest edge nears the floor (keep the existing analytic shadow, tune the falloff).
4. Ambient word tunnel around the camera during the peel, with the key terms (`generator, discriminator, style, latent, FID, …`) larger and in `--fake`/`--real` accent.
5. Fake depth of field for letters nearer than the focus plane.
6. Blank sheet gets the grain shader before the face resolves.
7. Auto-framing from the PDF (point 2 above), so swapping the paper never needs hand-tuned keys again.

Anything else ("it could also…") → flag it to Ahmed first (rule on scope creep). Performance rules of §4.7 still apply (≤25k instances, DPR cap 1.5, test on the presentation laptop at CP2).

### 4.7 The transition (S2) — the hook

**Improvements over the first idea (all required):** letters are the paper's **real text**; a second **ambient** letter layer fills a tunnel around the camera for "beside/behind you" depth; key terms are larger and accent-colored; the blank paper is **grain-textured**; the GAN "draws" by **resolving a generated face out of noise**; next scene is "How GANs work". Run the warp **once**; never reuse it.

**Assets** (`tools/extract_glyphs.py assets/paper.pdf`, PyMuPDF):
- `public/paper/page1.png` — page 1 at 2× (≥2480px wide).
- `public/paper/page1_noink.png` — same, text bounding boxes painted paper-color (figures/equations stay).
- `public/paper/glyphs.json` — `[{c:"G", x:.123, y:.045, w:.008, h:.011}]`, normalized 0–1 page coords, reading order, capped at 6000.
- `public/paper/vocab.json` — 300 most frequent words + a `keywords` list (`generator, discriminator, adversarial, latent, style, FID, …`).
- `public/demo/hero_fake.png` — one synthetic face, 768² (produced by the experiment, §6.1; use a placeholder until then).
- Log counts and any page it could not parse.

**Scene graph:**
- `PagePlane` (A4 ratio, world 10×14.14, z=0) with `page1_noink.png` + paper grain shader (procedural fbm noise, ~4% luminance + faint fiber lines).
- `GlyphInstances`: `InstancedMesh`, one quad per glyph, canvas char atlas (Newsreader). Attributes: `aStart(xy)`, `aUv`, `aDelay`, `aSpeed(0.6–1.6)`, `aDrift(xy)`, `aSpin`, `aKey(0/1)`.
- `AmbientTunnel`: 8000 instances, cylinder radius 0.6–7 around the camera axis, z∈[−45,+9], recycled when z>10 → −45; letters sampled from `vocab.json`.
- Camera: perspective FOV 50, at z=+9 looking −z. Start framing = S1 card framing exactly (**no visible jump on click**).
- Fog: linear, stage white, near 4 → far 45. Cheap vignette + 3% luminance grain. No bloom or heavy postprocessing.

**Timeline (t=0 at click; one GSAP master timeline, scrubbable in debug):**
| t (s) | What |
|---|---|
| 0.0–0.8 | **Hold.** Dolly so the page fills 90% height; slight breathing. |
| 0.8–2.0 | **Peel.** Glyphs detach in reading order + noise delay (spread = `peel.stagger` 1.2s). Each lifts +0.3z over 60ms then accelerates. Figures stay. |
| 2.0–3.4 | **Ramp.** `v` eases 2 → `warp.speedMax` (22 u/s). Ambient alpha 0→1. |
| 3.4–5.2 | **Cruise.** Sway: yaw `7°·sin(2πt/5.2)`, pitch `2.5°·sin(2πt/6.8+1)`, roll `1.2°·sin(2πt/4.4)`. Figures dissolve (noise threshold, 4.0–5.0). |
| 5.2–6.4 | **Decel.** `v`→0, letters exit past camera; sway envelope → 0. |
| 6.4–7.4 | **Settle.** Ambient alpha→0, camera eases flat-on (`easeInOutCubic`). Blank grain paper. |
| 7.4–8.0 | **Noise rises.** Pencil-grey speckle gathers in a 4×4u box at center (uNoise 0→.35). |
| 8.0–11.0 | **Resolve.** `hero_fake.png` appears via per-pixel threshold `hash(uv) < p^1.5` + blur LOD 64→24→8→0px; color enters in the last 30%. |
| 11.0–11.6 | Polaroid frame (white border 22px, 1.5° tilt, shadow `0 18px 40px rgba(0,0,0,.18)`); caption types in (Plex Mono 14px): `G(z) — generated, not photographed.` |
| click | Polaroid slides to left third, scale .55 → S3a. |

Streak: quad length scale `1 + streak.k·v` (k=.06 → max ≈2.3×), oriented along velocity. Near letters (z>6): larger, softer alpha edge (fake DOF).

**Knobs** — `src/fx/fx.config.ts`; URL override `?warp.speedMax=30`; live `lil-gui` panel on `D` with a "copy JSON" button:
```
warp.speedMax 22      warp.rampStart 2.0     warp.cruiseEnd 5.2
sway.yawDeg 7         sway.pitchDeg 2.5      sway.rollDeg 1.2
peel.stagger 1.2      peel.liftZ 0.3
ambient.count 8000    ambient.radiusMax 7
fog.near 4            fog.far 45             streak.k 0.06
key.scale 1.4         resolve.dur 3.0        noise.amp 0.35
lowfx false (halves counts, DPR cap 1)
```

**Backends:** `realtime` (default). `video`: `<video muted playsinline preload="auto" src="/video/warp.webm">` starts on click; first/last frame must equal the realtime scene's; paper grain is a DOM overlay above the video so both backends share it. Switch with `?warp=`. `?record=1` captures the realtime sequence via `MediaRecorder` on `canvas.captureStream(60)` and offers a `.webm` download (= the fallback video).

**Performance budget:** ≤25k instances total, DPR cap 1.5 (1 with `lowfx`), one draw call per layer, `powerPreference:"high-performance"`. **Test on the presentation laptop + projector at CP2**, not at the end.

**Optional "sketch" resolve** (pen-stroke face via potrace + `stroke-dashoffset`) = **cut-list #2**. Not built unless asked.

### 4.8 Fallback ladder
1. `?lowfx=1` 2. `?calm=1` 3. `public/video/warp_realtime.webm` (from `?record=1`) 4. Demo REPLAY mode is already offline-safe 5. Last resort: exported PDF/screenshots of each scene's end state.

---

## 5. DEMO UI ("Catch the Fake", scene S7)

### 5.1 Layout (1920×1080, Act II tokens)
```
┌ header 64px: THE FORGER & THE DETECTIVE · [REPLAY] · ⏱ ────────────────┐
│ LEFT 560           │ CENTER 640                 │ RIGHT 560            │
│ SOURCE             │ SPOTLIGHT 640² image        │ DETECTOR [v1 | v2]   │
│  ○ Real            │  + scanline + verdict chip  │ GAUGE  P(fake) 0–1   │
│  ○ StyleGAN2 ✓seen │ FILMSTRIP 8 tiles           │ ACCURACY BARS ×4     │
│  ○ Diffusion ✗unseen│                            │  seen·clean seen·jpeg│
│ CONDITION          │                             │  unseen·clean unseen·jpeg│
│  ○ clean ○ jpeg ○ blur│                          │ HUMANS vs MACHINE    │
└──────────────────────────────────────────────────────────────────────┘
```

### 5.2 Demo script and keys (5 min)
| Key | Beat | UI behavior |
|---|---|---|
| `1` | Baseline v1 vs seen generator, clean | 8 tiles scan in sequence (700ms scanline each, 150ms apart); verdicts land; bar `seen·clean` counts up |
| `2` | Switch to unseen generator | tiles re-scan; bar `unseen·clean` fills; **misses shown loudly** (hatch overlay + `MISSED`) |
| `3` | Apply JPEG, then blur | condition chips toggle; degraded-cell bars update |
| `4` | Switch to detector v2 (robust) | tabs switch; all four bars re-fill; delta badges `+x pts` |
| `H` | **Humans vs Machine** | 6 tiles, labels hidden, 8s countdown ring, audience votes by hand; reveal ground truth, then detector verdict; scoreboard updates |

Narration lines on screen are **templated from `metrics`** ("drops from {a}% to {b}%") so a surprise result doesn't break the script. If v1 generalizes well, the template says so honestly.

### 5.3 Component states (exhaustive)

**Sample tile**
| State | Border | Extras |
|---|---|---|
| idle | 1px `--border` | image saturate .9 |
| hover | 1px `--real` @40% | translateY −2px, 160ms |
| selected | 2px `--text` | becomes spotlight |
| scanning | 1px `--muted`, pulse 1s | scanline top→bottom 700ms linear |
| verdict-real | 2px `--real` | chip `REAL 0.03` |
| verdict-fake | 2px `--fake` | chip `FAKE 0.97`, glow `0 0 24px --fake @35%` |
| uncertain (.35–.65) | 2px `--warn` | chip `UNSURE 0.52` |
| revealed-wrong | 2px `--fake` + diagonal hatch 12% | chip `MISSED`, ✗ badge |
| revealed-right | as verdict | ✓ badge |
| error (image failed) | 1px dashed `--muted` | `—` placeholder |

**Gauge:** idle grey, needle at 0.5 / scanning needle jitters ±.03 at 8Hz / settled with spring (stiffness 170, damping 18) / color follows tile verdict states.

**Chips (source, condition, detector tabs):** default `--panel` + `--border` / hover border `--text`@40% / active fill `--text`@10% + border `--text` / disabled opacity .35, no pointer events / focus ring 2px `--real`.

**Accuracy bar:** empty (track only) → filling (900ms) → settled (value in mono, right-aligned) → delta badge (`--real` for up, `--fake` for down).

### 5.4 Modes
- **REPLAY** (default, the one used on stage): everything from `manifest.json`. Offline, deterministic. HUD chip `REPLAY`.
- **LIVE** (FastAPI on the laptop) is **cut-list #3**. Not built unless asked.
- On manifest load: validate with `zod` (`src/demo/schema.ts`). Invalid → full-screen error overlay listing the failing paths. Missing image → tile `error` state, not a crash.

---

## 6. EXPERIMENT, DATA, PART B SLIDES

### 6.1 Experiment (Colab T4; notebooks in `colab/`)
**Shared preprocessing (`colab/common/preprocess.py`) — used by EVERY image, real or fake:** resize to 256×256 with `PIL.Image.LANCZOS`, save **PNG** (lossless). Test-time conditions are applied only by `apply_condition(img, cond)`: `clean`, `jpeg75` (PIL JPEG quality 75), `blur1.0` (GaussianBlur σ=1.0). **Reals and fakes must never differ in resize filter, format, crop, or JPEG history** — otherwise the detector learns that difference and the demo is fake. Add a sanity test: train a tiny classifier on a re-encoded subset and confirm accuracy stays at chance for reals-vs-reals-reencoded.

**Data (record every source, model id, license, seed in `DATA.md`):**
| Split | Content | Count |
|---|---|---|
| `real/train`, `real/test` | FFHQ-distribution real faces (any FFHQ copy ≥256px) | 5000 / 1000 (disjoint) |
| `fake_seen/train`, `fake_seen/test` | StyleGAN2-ADA pretrained FFHQ (NVlabs `stylegan2-ada-pytorch`), ψ mixed 0.7–1.0, disjoint seeds | 5000 / 1000 |
| `fake_unseen/test` (**required**) | faces from a **different family**: an open diffusion pipeline via `diffusers` | 1000 |
| `fake_unseen2/test` (**optional**) | StyleGAN3 (sibling GAN) | 1000 |

If StyleGAN's custom CUDA ops don't build on Colab, it falls back to a slower reference implementation. That's acceptable; the demo only needs images.

**Detectors:**
- **v1 Baseline:** ResNet-50, ImageNet-pretrained, binary head, trained on clean seen (real vs StyleGAN2).
- **v2 Robust:** same, plus **Blur+JPEG augmentation, p=0.5**. Copy the blur-σ and JPEG-quality ranges **from the Wang et al. paper** (verify in the PDF).
- Fixed seeds; log versions; checkpoints to Drive; 2–3 epochs is enough.

**Evaluation (the matrix):** {v1, v2} × {seen, unseen} × {clean, jpeg75, blur1.0}. Each cell: 1000 real + 1000 fake. **Threshold fixed at 0.5 on every cell — never tuned on a test set.** Report accuracy and average precision (AP). Report whatever happens; a drop on unseen/degraded is likely, not guaranteed.

**Export (`tools/export_manifest.py`):** pick 200 demo images (balanced: reals, seen fakes, unseen fakes; ≥25% under degraded conditions), save as 256² JPEG q90 into `public/demo/img/`, write `manifest.json` (§6.2) with per-detector scores and the full `metrics` list.

### 6.2 THE CONTRACT — `public/demo/manifest.json`
```json
{
  "version": 1,
  "generators": [
    {"id":"sg2","name":"StyleGAN2","seen":true},
    {"id":"diff","name":"Diffusion","seen":false}
  ],
  "detectors": [
    {"id":"v1","name":"Baseline","aug":"none"},
    {"id":"v2","name":"Robust","aug":"blur+jpeg p=0.5"}
  ],
  "conditions": ["clean","jpeg75","blur1.0"],
  "samples": [
    {"id":"s001","src":"img/s001.jpg","label":"fake","generator":"sg2",
     "condition":"clean","scores":{"v1":0.98,"v2":0.97}}
  ],
  "metrics": [
    {"detector":"v1","generator":"sg2","condition":"clean","acc":0.0,"ap":0.0}
  ],
  "armsRace": []
}
```
- `scores[d]` = P(fake) ∈ [0,1]. `label` ∈ `real|fake`. `generator` is `null` for reals. `acc`/`ap` ∈ [0,1].
- `armsRace` stays `[]` (cut-list #1).
- The UI never hardcodes numbers; everything reads from here.
- **Mock (`tools/make_mock_manifest.py`):** ≥60 placeholder images (gradient + label text), plausible random scores, same schema, deterministic seed. Real file replaces it with zero code changes.

### 6.3 Part B scenes (`src/scenes/paperB/`)
- **S5** Paper B card (same card component as S1, dark variant).
- **S6** (one click each): (1) the question: does a detector trained on one generator catch others? (2) setup: the paper's detector and training data (verify details in the PDF), (3) augmentation Blur+JPEG, (4) the paper's generalization table, **cropped from the PDF**, (5) takeaway.
- Content comes from the PDF itself (crops, tables). The classmate only presents these slides; he gets no build tasks.

---

## 7. OWNERSHIP AND GIT

Ahmed owns and builds every file in the repo: `src/`, `tools/`, `colab/`, `public/demo/`, `DATA.md`. The classmate builds nothing; he only presents Part B (and the shared demo).

Git: feature branches off `main`; merge at checkpoints, with the user's go.

---

## 8. CHECKPOINTS — acceptance criteria (each is a mandatory stop)

### CP0 — decisions
- §2 answered. `CLAUDE.md`/`AGENTS.md` created. Repo scaffolded with the §4.1 tree (empty files allowed), `git init` under the user's identity.
- **Done when:** the user confirms the answers.

### CP1 — shell
- [ ] `npm run dev` serves; `npm run build && npm run preview` works with the network off (fonts load).
- [ ] Letterbox correct at 1280×720, 1920×1080, 2560×1440 and a portrait window (no distortion).
- [ ] S0 and S1 render per §4.6; every key in §4.3 works (except `N`).
- [ ] `tools/make_mock_manifest.py` produces manifest + ≥60 images; app validates it with `zod`; deliberately broken manifest shows the error overlay.
- [ ] `motion/paper-flight/studio/prepare.py` runs on `assets/paper.pdf` (§4.7a), with geometry computed from the PDF, and logs the glyph count; `check_scene.py` passes on the rebuilt `.blend`. (`tools/extract_glyphs.py` is dropped unless the port needs a smaller JSON.)
- [ ] Dashboard skeleton renders 3 columns from the mock manifest (static, no animation).
- [ ] Quality gate (rule 10) green.

### CP2 — the transition
- [ ] S1: the sheet falls, lands, turns to the title; abstract hold reads clearly at 1920×1080; no visible jump from S1 step 3 into S2.
- [ ] The seven look upgrades in §4.7a each shown (screenshot or clip) and individually switchable in the knob panel.
- [ ] Page text leaves in reading order; letters come from their true positions; figures dissolve; ends on blank grain paper.
- [ ] Ambient letters pass beside the camera; sway visible but gentle (roll ≤ 1.2°).
- [ ] Resolve ends with the polaroid + caption; next click slides it left.
- [ ] fps overlay (`D`) ≥ 58 average on the presentation laptop with default knobs; `?lowfx=1` ≥ 55; knob GUI + "copy JSON"; URL overrides work.
- [ ] `?calm=1` crossfade works; `?record=1` downloads a `.webm`; `Shift+→` finishes the transition from any t.
- [ ] Back from S3a restores the polaroid state; back from S2-end snaps to S1.
- **User test:** feedback in this format, one block per issue:
```
scene:  S2 / warp / ~0:03
issue:  letters feel too uniform
want:   more depth variation, a few huge ones
knob:   ambient.radiusMax / key.scale   (or "don't know")
perf:   fps 38 on <machine>
```
- **Done when:** the user approves the feel.

### CP3 — Part A complete
- [ ] S3a–3e and S4 per §4.6; each click advances exactly one beat; no text < 18px.
- [ ] `make_toy_trajectory.py` produces `public/toy/trajectory.json`; 3c replays it deterministically; `?toy=live` works.
- [ ] 3e shows `—` for any value missing from `results.ts`; nothing invented.
- [ ] S4 ink flood hands off to Act II tokens; glitch fires once.

### CP4 — full run
- [ ] Demo dashboard on the **real** manifest: all tile/gauge/chip/bar states from §5.3; keys `1 2 3 4 H` work; narration is templated from `metrics`.
- [ ] Humans-vs-Machine: 6 hidden tiles, 8s ring, reveal order correct, scoreboard updates.
- [ ] Paper B scenes (S5–S6) built from the PDF; copy strings centralized.
- [ ] Full untimed run-through S0→S9 without errors; timer shows total.
- [ ] Switching mock ↔ real manifest needs no code change.

### CP5 — feature freeze
- [ ] Three timed rehearsals recorded in the report (durations).
- [ ] `warp_realtime.webm` recorded and tested as fallback; `?calm=1` and `?lowfx=1` verified on the presentation machine + projector.
- [ ] Wi-Fi-off run of the production build, start to finish.
- [ ] `dist/` build tagged; bug-fixes only after this point.

---

## 9. PHASES (no deadline; each phase ends at its checkpoint)

All of it is Ahmed's work. Two streams run in parallel: the app (in the repo) and the experiment (Colab notebooks you write, Ahmed runs).

| Phase | App | Experiment (runs in the background) |
|---|---|---|
| **P1 Foundation** | CP0, scaffold, engine, nav, S0–S1, mock manifest, `extract_glyphs.py` → **CP1** | **start data generation first** (longest-running job) |
| **P2 Transition** | Ink warp (realtime); Resolve + tuning; test on the presentation machine → **CP2** | train v1; eval seen/unseen; v2 + full eval matrix |
| **P3 Part A** | S3a–e, S4 → **CP3** | export `manifest.json` + `hero_fake.png` |
| **P4 Integration** | Demo UI on the real manifest; Paper B scenes in `paperB/` → **CP4** | re-run or fix anything the dashboard exposes |
| **P5 Rehearse** | Timed rehearsals, fallback recording, projector test → **CP5** | |

---

## 10. SCOPE CONTROL

**Cut order if scope needs trimming (cut from the top; never from the bottom):**
1. Arms-race chart · 2. Sketch resolve · 3. LIVE mode / FastAPI · 4. Presenter notes window · 5. Blender video backend · 6. Unseen generator #2 · 7. FR/EN toggle · 8. Glitch effect · 9. 1D toy → static diagram · 10. Ambient tunnel (keep peel + page letters only)

**Never cut:** the ink warp basics (the hook) · REPLAY demo on the real manifest · Humans-vs-Machine · the fallback ladder · rehearsals.

**Off by default, don't build unasked:** Blender backend, LIVE mode, arms race, sounds, bilingual, presenter window, sketch mode.

---

## 11. RISKS

| Risk | Mitigation |
|---|---|
| Real/fake preprocessing mismatch → fake results | shared `preprocess.py` (§6.1) + the re-encode sanity test |
| Presentation laptop/projector too weak for the warp | CP2 test on the real machine; fallback ladder |
| Fonts/assets fail offline | everything self-hosted; Wi-Fi-off test at CP1 and CP5 |
| Fullscreen blocked | press `F` once after load; rehearse it |
| StyleGAN custom ops won't build | reference-implementation fallback; the demo only needs images |
| Detector generalizes "too well" → no dramatic drop | templated narration; report honestly |
| Threshold tuning on test sets | fixed 0.5 everywhere (§6.1) |
| Motion discomfort | roll ≤ 1.2°, warp total ≤ 7.4s, `calm` mode |
| Pasted-in paper figures are copyrighted | crop only what's needed, cite, keep to the talk |

---

## 12. SESSION KICKOFF PROMPTS (copy-paste)

**Prompt 1 — the app (start here):**
```
Read docs/HANDOFF.md fully. It is the spec. You are building the app.
Ask me the §2 open items in one short message (skip any I answer below).
Then do ONLY CP0 and CP1. Stop and send the CP report.
Overrides: [language / names / anything else]
```

**Prompt 2 — the experiment (optional second session, runs in parallel):**
```
Read docs/HANDOFF.md fully. It is the spec. You are building the experiment.
Ask me the §2 open items that affect you (O1, O2, O4) in one short message.
Then do ONLY the data and detector work in §6.1 up to the first full evaluation matrix. Write the notebooks in colab/ (I run them in Colab), plus DATA.md and tools/export_manifest.py.
Do not touch the app code. Stop and send the report.
```

---

## APPENDIX A — Blender backend (optional, cut-list #5; only if the user asks)

**Mostly superseded by §4.7a:** the Blender scene and its build/check scripts already exist in `motion/paper-flight`. Use them to render the `.webm` fallback (original README, "After animation approval"). The from-scratch recipe below is only for anything the existing scene cannot do.

1. Match units to §4.7: page plane 10×14.14 at z=0; camera z=+9 looking −z; FOV 50.
2. Page plane: `page1_noink.png` on a flat/emission shader so it stays exact.
3. Letters: Geometry Nodes → *Distribute Points on Faces* (≈6000) + points in a cylinder for ambient → *Instance on Points* from a Collection of letter meshes (Text → Convert to Mesh, extrude .002); *Random Value* picks the instance; position += `(0,0,v(frame)·speed·rand)` with per-point delay.
4. Camera keyframes: dolly-in and sway per §4.7.
5. Render: EEVEE, 1920×1080, 60fps, motion blur on, DOF on, **View Transform = Standard** (Filmic/AgX greys out the white), PNG sequence.
6. Encode:
```
ffmpeg -framerate 60 -i f_%04d.png -c:v libvpx-vp9 -b:v 0 -crf 24 -pix_fmt yuv420p -g 30 -an warp.webm
```
7. First frame = S1 card framing; last frame = blank paper; grain stays a DOM overlay.

## APPENDIX B — Q&A prep (for the speakers)

- *Why does the detector fail on unseen generators?* Detectors latch onto generator-specific artifacts (e.g., upsampling fingerprints); a new generator has different ones.
- *Why not watermark?* Only works if every generator cooperates; doesn't cover existing or open models.
- *What does FID measure?* Distance between feature statistics of real and generated sets; lower is better; not a per-image test.
- *Mode collapse?* G covers only a few modes of the data distribution; visible in the 1D toy.
- *What did StyleGAN2 fix?* Droplet artifacts (weight demodulation), plus path-length regularization and architecture changes.
- *Next step?* Frequency-domain features, more diverse training generators, compression-robust detection.
- *Ethics?* Synthetic faces only; deepfake harms; dual use of the same research.

## APPENDIX C — Papers to have open
Local copies live in `docs/papers/` (StyleGAN2 and Wang et al. 2020). Part A's PDF is also copied to `assets/paper.pdf`.
- Karras et al., "Analyzing and Improving the Image Quality of StyleGAN" (StyleGAN2), CVPR 2020 (arXiv 1912.04958).
- Wang et al., "CNN-generated images are surprisingly easy to spot… for now", CVPR 2020.
- Goodfellow et al., "Generative Adversarial Nets", NeurIPS 2014.
