CP3 IMPLEMENTED

run:    npm run dev
        python tools/make_toy_trajectory.py
        python tools/crop_paper_figures.py
test:   Advance through the two objective highlights and four StyleGAN2 cards. On the toy slide use Space to step or hold to train. Right arrow goes to the next scene. Use ?toy=live to run the trainers in JavaScript.
        The NumPy replay regenerates identically across two local runs. Browser run-through covers each Part A scene.
        With no supplied FID, the results slide shows an em dash and a paper figure. S4 shows the addendum caption and floods to the yellow shared by the demo. The 240 ms glitch plays on entry to S5.
known:  The current face imagery uses synthetic placeholder exhibits. The paper figure remains at its original labeling and scale.
asks:   DEFAULT omit unsupplied paper results.
next:   CP4 continues with the demo controls, the second paper and the wrap.

## Toy GAN after review

The one-dimensional example has three guided beats: compare the real and generated values, reveal the discriminator score on a separate graph, and watch the generator approach the target. Space still trains one batch in replay and live modes.
