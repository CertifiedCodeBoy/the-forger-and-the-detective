# Paper Flight

This folder is the standalone motion study. Copy the whole folder to reuse it in a different project. Its source PDF, scripts, web textures and Blender assets travel together. **Paper Flight v1.blend** preserves the original portrait fall and sparse type effect. **Paper Flight.blend** contains the revised landscape descent and full-page release.

Open **Paper Flight.blend** in its own Blender instance. The file opens on frame 1 in camera view. With the pointer in the 3D viewport, press **Space** to play or pause. Click the current-frame number in the timeline and enter a frame to inspect a pose. **Numpad 0** restores the camera view if you orbit away. All images and typefaces are packed into the file.

The local website is **presentation/index.html**. Open it in a browser and select **Begin story**. The answer appears and the sheet lands automatically. At the title, playback hands over to scrolling. Scroll back to rewind, use the four chapter buttons to jump, or use the left and right arrow keys. Escape stops the automatic opening. The PDF link opens all eight pages. The page runs offline.

## Review frames

| Frames at 24 fps | What to look for | Suggested review decision |
| --- | --- | --- |
| 1–43 | The opening asks “Can one hand learn from another?” A suspended first page establishes the object. | Is the question clear to someone seeing the research for the first time? |
| 44–90 | The answer introduces shared geometry. Blender reveals words and the website types characters. | Can the presenter deliver the line comfortably? |
| 91–153 | The page lifts out of its opening pose, swings left, turns its edge and swings back as it descends. A large area light casts its shadow. | Watch the edge and shadow together. Adjust sideways travel for more flutter or more weight. |
| 154–180 | The lowest edge touches down at 168. The curl relaxes against the floor until the sheet rests flat in landscape. | Check frames 155, 168, 175 and 180. |
| 181–240 | The camera turns 90 degrees around the stationary sheet and approaches the overhead title composition. The type reads upright at 224. | Scrub from 180 to 224 with the side edges in view. |
| 241–306 | The camera follows the left column to the abstract. Frame 288 is the reading hold. | Check the abstract heading, text size and amount of time you want for narration. The browser can stay here indefinitely. |
| 307–374 | Original printed glyphs peel away at staggered times. The camera accelerates between them. | Scrub 325–355 slowly to judge density, distance to lens and rotation. |
| 375–424 | The last push resolves into warm-white cellulose strands. The camera holds its final position from 408. | Review the fiber scale and final hold. Frame 424 is the join for a future demo. |

## Paper and story

The source is *Scaling Cross-Embodiment World Models for Dexterous Manipulation*, Zihao He, Bo Ai, Tongzhou Mu, Yulin Liu, Weikang Wan, Jiawei Fu, Yilun Du, Henrik I. Christensen and Hao Su. The supplied copy is arXiv:2511.01177v3, dated 21 July 2026. Page one is US Letter, 612 × 792 PDF points. The title, byline, affiliations, original pink project link, two columns and arXiv margin label all come directly from that page.

The opening question is presentation copy. The paper represents hands as sets of 3D particles and expresses actions through particle displacement. That is the basis for the typed response and the short browser caption. The robotics talk and its planned box demonstration now live in the parent project's slide deck.

## Editing the shot

**For a quick visual revision**, use Save As in Blender and edit the new file. The Outliner has collections for the white studio, printed sheet, lifted ink and opening typography. The camera and page transforms have keys at each integer frame. For changes to a whole arc, edit the score and regenerate a fresh version. This also keeps the browser rehearsal aligned.

| File or object | Edit here |
| --- | --- |
| `studio/prepare.py`, `CAMERA` | Each row contains frame, focus X/Y/Z, distance and inclination in degrees. The lens is 45 mm on a 36 mm sensor. Distance interpolates logarithmically so the last few millimeters retain apparent motion. Equal neighboring poses make a hold. |
| `studio/prepare.py`, `landscape_fall()` | A decaying lateral oscillation drives drift and bank. Delayed bend and twist deform a 38 × 48 mesh. At each frame the lowest deformed point determines floor clearance. The separate `cameraTurn` curve begins after the sheet settles. |
| `page_assets()` | Exports page one at 2448 × 3168 and extracts all 4,876 non-whitespace printed glyphs, including punctuation, rotated sidebar and colored link. Original glyph paths, baseline angle, color and scale come from the embedded PDF artwork. Page-local X = x / 306 − 1 and Y = (396 − y) / 306. The landed sheet has a 90-degree world-Z rotation. |
| `studio/build_scene.py` | At frame 300 the original printed mesh gives way to a clean sheet and registered vector ink. A point mesh with sampled absolute shape keys drives 4,876 instances from 187 reusable outlines. Each character has its own release time, drift and rotation. The browser submits the same population in one draw call. |
| `Cellulose · macro insert` in the printed-sheet collection | The object name begins with “Cellulose”. A small 160 × 160 relief grid and packed texture supply detail for the close camera. The printed material also develops fine grain during the dive. The paper texture is procedural artwork. |
| `presentation/scene.js` | Lightweight WebGL rehearsal. The mesh, curl equations, camera interpolation and glyph trajectories use the shared score. Browser lighting and floor shadow are approximations. Native static fallback and reduced-motion chapters are also available. |
| `presentation/story.js` | Click playback, scrolling, chapter buttons, keyboard navigation, optional WebM seeking and the future demo event. |
| `presentation/index.html` and `style.css` | Opening typography, source link, abstract caption, chapter controls and portrait layout. The browser uses live text so it stays sharp and accessible. |

## Rebuilding a review file

Run these commands from this **paper-flight** folder in PowerShell. The checked installation is Blender 5.1.1. Asset preparation uses the system Python with PyMuPDF, Pillow, NumPy and fontTools. The Blender scene builder uses Blender’s bundled Python. Existing generated assets are enough to rebuild the scene without extracting the PDF again.

```powershell
python studio/prepare.py
$blenderExe = 'E:/programs/blender-5.1.1-windows-x64/blender-5.1.1-windows-x64/blender.exe'
& $blenderExe -b -noaudio --factory-startup --threads 1 --python-exit-code 1 --python studio/build_scene.py -- 'Paper Flight next.blend'
& $blenderExe -b 'Paper Flight next.blend' -noaudio --factory-startup --threads 1 --python-exit-code 1 --python studio/check_scene.py
```

The builder expects a fresh background process and a new output filename. The verifier checks packed assets, edge contact, camera turn, readable title and abstract framing, each glyph’s origin, near-field flight and every glyph’s final position behind the camera. Depth precision follows camera distance. The fiber insert fills an actual hole in the surrounding sheet, eliminating overlapping faces during the macro move.

The browser copy of the score and offline textures are generated together in `presentation/assets`. Reload the browser after rebuilding. If the server is running from the parent robotics project, open `http://127.0.0.1:8376/paper-flight/presentation/`. The portable entry point is `presentation/index.html`.

## After animation approval

The machine reports Intel Iris Xe graphics and 15.8 GiB of usable system RAM. This scene uses deterministic deformation, frame-dropping viewport playback and Solid texture view. There is no simulation cache to bake. Playback speed, final lighting and rendering time still need a measurement on the idle machine.

1. Wait for the other Blender job to finish and for the owner to approve this animation. Work from an approved copy. For the first lighting check, use frames 142, 224, 342 and 408 at 50% resolution. Compare the contact shadow, print contrast, passing ink and fiber relief before choosing final samples.
2. For the website export, use frames **91 through 424 inclusive** at **24 fps**, 334 frames total. The website supplies its own opening through frame 90. Save a PNG sequence to a dedicated folder so an interrupted job can resume. The scene’s default filename prefix is `//frames/paper-`.
3. With a verified sequence named `paper-0091.png` through `paper-0424.png`, the following FFmpeg command makes the browser clip. Frequent keyframes support reverse scrubbing. The thread limit keeps the encoder’s working set modest.

   ```powershell
   ffmpeg -framerate 24 -start_number 91 -i 'frames/paper-%04d.png' -frames:v 334 -c:v libvpx-vp9 -b:v 0 -crf 29 -g 8 -threads 2 -row-mt 1 -pix_fmt yuv420p -an 'presentation/assets/paper-flight.webm'
   ```

4. Add `<meta name="paper-film" content="assets/paper-flight.webm">` in the document head. The player maps frame 91 to video time zero, holds the final encoded frame and returns to live HTML when scrolling back to the opening. Check both directions over HTTP. If the clip fails to load, the rehearsal remains available.
5. For the next project, the player emits `paperstory:end` when scrolling reaches frame 424. This is the extension point following the fiber hold.
