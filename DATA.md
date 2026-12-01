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

The face reveal and the burning exhibit use a synthetic portrait of a fictional adult produced with OpenAI Image Generation. The local asset is `public/demo/hero_fake.png` at 512 × 512. It is a presentation asset and was not used for training or evaluation. Replace it with the experiment portrait when exporting the real demo.
