CP4 IMPLEMENTED

run:    npm run build
        npm run preview
test:   Advance from S0 through S8. S8 shows the wrap and elapsed time and serves as the Q&A endpoint. The addendum Q&A entries are in the scene's presenter data.
        S5 includes the supplied paper's title block. S6 uses the supplied paper's Table 2 for the cross-generator comparison.
        In S7 use 1 for the clean seen baseline, 2 for unseen, 3 for JPEG and blur, 4 for the robust detector and H for audience voting.
        H opens six hidden exhibits for eight seconds. The presenter records the room's majority vote per image using the Real/Fake buttons. The interface reveals ground truth before the detector scores each sample.
        Browser checks covered the scene sequence, demo keys, vote phases, live toy training, manifest-backed wrap, and localhost-only delivery in the production preview. Typecheck, lint and build pass.
known:  The real manifest and experiment hero image are pending the experiment export. The bundled manifest is labeled Mock replay. Replace the manifest and its images together to use the real dataset. Experiment accuracy and robustness remain unverified.
        S8 carries Q&A because the scope fence permits no new scenes. Paper A FID also remains unset.
asks:   DEFAULT use the mock manifest for rehearsals until the experiment export arrives.
next:   CP5 on the presentation laptop and projector. Verify frame rates, run the Wi-Fi-off rehearsal, and record and test the final fallback.

## Visual revisions after review

Paper B uses a perspective entrance for its setup diagram and figures. Figure 5 illustrates blur and JPEG robustness, Table 2 remains the generalization evidence, and Figure 7 illustrates frequency patterns. The scene-by-scene speaking script is in docs/PRESENTER_SCRIPT.md, including click cues and mock-versus-measured demo wording.

The forger slide now has two advances: send the image for scoring, then stamp it fake and burn the paper exhibit. The Paper B handoff reveals the original title block inside a 3D case file. The next scene animates training batches and fans out the unseen test generators beside the frozen detector.

## Measured public release

The default S7 manifest now contains scores from both published CNNDetection checkpoints. The website serves the 72 evaluated image variants and a Data sources page with credits. The hero portrait in the reveal is StyleGAN2 sample face-0008. Rehearse with the measured replay and treat each 16-image accuracy cell as a demonstration on that sample. The timed laptop and projector checks remain part of CP5.
