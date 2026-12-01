# CP1 report (accepted 2026-12-01)

```
CP1 DONE  (HANDOFF + ADDENDUM_01 applied; CP0 checks included)
run:    npm install
        npm run dev                              → http://localhost:5173
        npm run build; npm run preview           → http://localhost:4173 (Wi-Fi off test)
        python tools/make_mock_manifest.py
        python tools/extract_glyphs.py assets/paper.pdf      (S1 card page image)
        cd motion/paper-flight
        python studio/prepare.py
        $b='E:/programs/blender-5.1.1-windows-x64/blender-5.1.1-windows-x64/blender.exe'
        & $b -b -noaudio --factory-startup --threads 1 --python-exit-code 1 --python studio/build_scene.py -- 'Paper Flight (StyleGAN2).blend'
        & $b -b 'Paper Flight (StyleGAN2).blend' -noaudio --factory-startup --threads 1 --python-exit-code 1 --python studio/check_scene.py
test:   1. prepare.py logs the layout and "Glyphs: 3846 in SVG, 3846 non-whitespace in PDF text layer".
        2. check_scene.py prints "Scene verified without rendering."
        3. Paper Flight (StyleGAN2).blend: title legible at 224, abstract legible at 288.
        4. http://localhost:5173/motion/paper-flight/presentation/index.html, chapters 3 and 4: abstract hold, glyphs fly to the abstract, fibers fill the frame.
        5. App S1 step 1: title, authors, "NVIDIA. CVPR 2020, first on arXiv, Dec 2019", why-line.
        6. src/copy/en.ts holds every ADDENDUM_01 §E string.
        7. Keys (→ Space PageDown ← PageUp Shift+→ F B . W G R T D), letterbox at 1280×720 / 1920×1080 / 2560×1440 / portrait.
        8. Break public/demo/manifest.json → overlay lists the failing paths.
known:  - Rehearsal scene.js/story.js read SHOT.target instead of the old paper's dive point.
        - Names: §E applied (authors, Wang et al., citations); credits.ts empty, so no presenter names on S0/S8.
        - Venue "CVPR 2020" from ADDENDUM_01 §B (the PDF only says arXiv).
        - Demo restyled at the user's request: evidence-yellow / ink / paper, violet for the forger, Archivo.
resolved after review:
        - PDFs moved to docs/papers/ (no code referenced the old paths; prepare.py reads assets/paper.pdf).
        - S1 why-line = "The face generator behind our demo." (user). PDF check: not contradicted. Nuance only:
          the PDF evaluates StyleGAN2 on FFHQ faces and on LSUN cars/cats/churches/horses, and our demo's
          fakes come from StyleGAN2-ADA (HANDOFF §6.1), a later variant.
        - Everything committed; reference .blend and regenerable output git-ignored
          (presentation/assets/*, rebuilt .blend, public/paper/*, node_modules, dist).
        - One palette from S4 on: Act II tokens are now the demo palette (#F2C12E field, #141414 ink,
          #FFFDF4 paper, #5B34F5 forger); the S4 flood (CP3) fills with Act II --bg, i.e. the demo's yellow.
next:   CP2.
```
