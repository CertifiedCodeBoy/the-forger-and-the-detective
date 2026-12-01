# DATA

Every data source, model id, license and seed used by the project (HANDOFF §6.1, rule 6).
Synthetic faces only; real images appear only as samples from a properly licensed face dataset.

## Current contents

| Path | What | Source | License | Seed |
|---|---|---|---|---|
| `public/demo/manifest.json`, `public/demo/img/*.jpg` | **Mock** manifest: 72 placeholder images (grey gradient + blurred portrait oval + sample id, no real faces, no class hint), mock scores | `tools/make_mock_manifest.py` | generated, no third-party data | 7 |

## To record (experiment stream)

| Split | Source / model id | License | Seeds | Count |
|---|---|---|---|---|
| `real/train`, `real/test` | | | | |
| `fake_seen/train`, `fake_seen/test` | | | | |
| `fake_unseen/test` | | | | |
| `public/demo/hero_fake.png` | | | | |

The face reveal uses a locally drawn synthetic illustration in `public/demo/hero_fake.png` until the experiment supplies its own generated sample.
