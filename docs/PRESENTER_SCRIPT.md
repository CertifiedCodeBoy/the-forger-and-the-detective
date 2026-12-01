# The Forger & the Detective — presenter script

Use the quoted paragraphs as words you can say. The instructions in italics are your cues. Press **→** to advance and **←** to go back. In the toy GAN, **Space** runs a training batch and **→** leaves the scene. **Shift+→** finishes a running animation.

**Before the talk.** Check the top of the demo screen. If it says **Mock replay**, use the rehearsal wording in S7 and S8. The images and scores are placeholders. Read the measured-results wording only after the experiment has been exported to the app.

## Part A · The forger

### S0 · Opening

*Let the falling letters run. Ask the question and give the room a moment.*

> If I show you a face that looks like a normal photograph, what would convince you that a computer made it? We’re going to look at both sides of that problem. We’ll start with the model that makes the image, then look at a model that tries to detect it. The question we’ll end with is whether the detector can cope when the method that makes the image changes.

### S1 · StyleGAN2 paper

*Advance, then let the sheet land and the camera reach the title. Advance once more to the abstract.*

> This CVPR 2020 paper is the source of StyleGAN2. The authors started with StyleGAN and studied recurring problems in the images it produced. One of those problems looked like a little droplet or blob in the image. They examined what was happening inside the network and changed how the network shapes its images.
>
> The abstract also gives us an idea we’ll come back to. A generator can leave clues about how an image was made. To see where those clues might come from, let’s first look at what a generator actually does.

### S2 · From paper to face

*Advance. Let the text peel and the camera move through the sheet. Resume when the portrait and the two cues appear.*

> On the left is the forger. Give it a set of random numbers and it turns them into an image. Give it different numbers and you can get a different face. The portrait in the middle stands in for the image that comes out.
>
> On the right is the detective. During training, it sees both examples from the dataset and images the forger made. Its job is to score how real each example looks. The forger learns from that feedback.

### S3a · The two models

*Advance to send the print toward the discriminator. Advance again for the verdict and let the print burn away.*

> Both models are looking at the same image. The generator wants the discriminator to score it as real. The discriminator sees a generated example and is trained to score it as fake. The score is feedback the generator uses to improve on its next training step. The fire is a visual cue for the fake verdict. Later we’ll look at a separate detector trained to spot generated images.

### S3b · The objective

*Advance once per underlined term.*

> The first term is for real images. The discriminator wants the score on a real image to be close to one. The second term is for generated images. Here the discriminator wants the score close to zero. The generator benefits when its generated images receive higher realness scores. That opposing feedback is the game in the equation.

### S3c · A GAN in one dimension

*Point to the orange and grey curves. Press Right once for the feedback beat and again to see the result. Space is optional if you want to demonstrate one extra batch.*

> Imagine each example is a number on the same line. The grey curve shows where real numbers tend to land. Orange shows what the generator is producing. At the start, those two groups are easy to tell apart.

> The blue line below is the discriminator’s score. High means ‘looks real.’ The generator uses those scores as feedback and changes the numbers it makes.

> Now look at the orange curve. It has moved towards the grey target. With both groups landing in almost the same place, the blue score is flatter. In this toy example, that’s what learning to imitate the real data looks like.

### S3d · What StyleGAN2 changed

*Advance one card at a time.*

1. **Mapping.** “The random input is called z. A mapping network converts it into an intermediate code called w. That code gives the synthesis network a way to control the image.”
2. **Modulation.** “The same style code can influence several layers. Early layers work at a coarse scale. Later layers work at finer scales, where more local details appear.”
3. **Demodulation.** “The authors changed how style affects the convolution weights and how those weights are normalized. This redesign reduces the recurring droplet artifacts they identified.”
4. **Training.** “Path-length regularization encourages similar-sized changes in the style code to make more consistent-sized changes in the image. The design also moves away from progressively adding layers during training. The resulting generator was easier to invert. That means you can try to find a style code that reconstructs an image and use the match as evidence for attribution.”

### S3e · Results and figure

*Point to the architecture figure. Read a FID result only if a verified value is present.*

> This figure shows where the design changed. Follow the convolution block and look for modulation and demodulation. The paper also evaluates the results with FID. At a high level, FID compares the distribution of features in a set of generated images with those from a set of real images. A lower score means the two sets are closer under that measure.

### S4 · Handoff

*Read the first line, pause for the caption, then advance and hand off.*

> It fools the detective it trained with. Three weeks later, another study tested StyleGAN2 from the outside. What happens when a detector sees a generator it never trained on?

## Part B · The detective

### S5 · The detector paper

*Let the case file slide in and open before introducing the title.*

> This paper asks whether a detector trained on one method of image generation can pick up clues that transfer to other methods. The title ends in “for now” because generation techniques keep changing.

### S6 · The study in five beats

1. **Question.** *Point to the two training stacks as a batch enters the detector.* “Can we train with fake images from one generator, then catch images made by other generators that were left out of training?”
2. **Setup.** *Point to the lock, then the fan of test generators.* “The fake training images came from ProGAN. The model was an ImageNet-pretrained ResNet-50 fine-tuned on two classes, real and generated. The study then evaluated that detector on other CNN generators.”
3. **Blur and JPEG.** *Point to one pair of charts in Figure 5.* “Images often get blurred or compressed when they’re uploaded or shared. The authors added blur and JPEG compression during training, then tested how scores held up as those effects became stronger. Each chart is a different test set, so compare curves within a chart first.”
4. **Generalization.** *Point across one row in Table 2.* “The columns are test generators. The rows compare training choices. The values are average precision, which summarizes how well the model ranks fake images above real ones across different thresholds. In many columns the augmented model does better, and the size of that benefit varies by generator.”
5. **Takeaway.** *Point at the two rows in Figure 7.* “These heatmaps summarize the frequency patterns in real and generated images. They show that the types of visual detail can differ across datasets. The paper’s result is about CNN generators. Our demo asks what happens when the held-out examples come from diffusion, a different way of making images.”

## S7 · Catch the Fake

*In rehearsal, say:* “This is the mock replay. The images and scores are placeholders so we can practice the sequence.” *If the experiment export is loaded, say:* “This is a replay of our evaluation. The displayed scores were computed before the talk.”

| Key | What to say |
| --- | --- |
| **1** | “Here’s our baseline detector on clean images. The fake examples come from the generator family it saw during training. The gauge shows its fake score for the current image.” |
| **2** | “Now the fake examples come from diffusion. Read the two accuracy bars for the seen and unseen sets. Let’s see how far the detector generalizes.” |
| **3**, then **3** again | “Now we change the image condition. First JPEG compression, then blur. How much does the score move when the images are processed?” |
| **4** | “We’re switching to the second detector. It used the same training setup, with blur and JPEG added during training. Watch the change in points and compare the cells separately.” |
| **H** | “You have eight seconds. For each image, vote real or fake by hand.” *Record the room’s majority under each image. When the timer ends, read the ground truth first, then discuss the detector’s verdicts.* |

If you get a surprising result, read what the screen shows. “Accuracy rose,” “accuracy dropped,” and “accuracy held” are all valid outcomes.

## S8 · Wrap and questions

*Read the labeled findings once the real manifest is loaded. During rehearsal, use the placeholder wording.*

> The two papers put us on each side of the same problem. StyleGAN2 improves how a generator makes images. The detection paper shows that a detector can transfer across several CNN generators. Our experiment tests where that transfer holds when we change the generator family and the image processing. The findings apply to the particular models and conditions we tested. Thanks. What questions do you have?

### Answers you can keep handy

- **How do accuracy and average precision differ?** Accuracy uses a fixed cutoff to turn scores into labels. Average precision looks at the ranking across cutoffs. The paper’s table and our demo bars answer slightly different questions.
- **What’s the difference between a GAN and diffusion?** A GAN generator typically maps a random input directly to an image. A diffusion model typically builds an image by iteratively removing noise. That difference motivates the unseen test.
- **Do detectors always fail on newer generators?** The answer depends on the training data, generator and image conditions. The demo compares those cases and reports what we observed.
- **Why pair these papers?** The detection paper evaluated the recently released StyleGAN2 as an additional test. The generator studied in Part A is one of the examples Part B examined.
- **Can a score prove an image is fake?** Treat the score as one signal. For an important decision, look for the image’s provenance and corroborating evidence as well.
