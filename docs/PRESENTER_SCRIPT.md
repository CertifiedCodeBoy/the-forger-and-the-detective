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

*Advance. Point to the generated example, then the real-class example.*

> The generator makes the fake example. The discriminator compares this kind of example with real images from the training dataset. As training goes on, the generator makes harder examples and the discriminator tries to get better at telling them apart. The discriminator here is part of GAN training. Later we’ll talk about a separate detector trained to recognize images from a generator.

### S3b · The objective

*Advance once per underlined term.*

> The first term is for real images. The discriminator wants the score on a real image to be close to one. The second term is for generated images. Here the discriminator wants the score close to zero. The generator benefits when its generated images receive higher realness scores. That opposing feedback is the game in the equation.

### S3c · A GAN in one dimension

*Point to the legend. Press Space a few times and wait for the curves to move.*

> Think of the grey curve as the distribution of real training examples. The orange curve shows where the generator puts its samples. The blue curve shows how the discriminator scores points along this line. The little arrows show how numbers fed into the generator map to new positions.
>
> Each time I press Space, the two models get another training batch. Watch the orange curve as it moves towards the grey curve. You can also see the blue curve change as the discriminator reacts. This toy example uses numbers on a line so we can watch the same training game we use for images.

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

> This paper asks whether a detector trained on one method of image generation can pick up clues that transfer to other methods. The title ends in “for now” because generation techniques keep changing.

### S6 · The study in five beats

1. **Question.** *Point to the start and end of the diagram.* “Can we train with fake images from one generator, then catch images made by other generators that were left out of training?”
2. **Setup.** *Trace the three blocks.* “The fake training images came from ProGAN. The model was an ImageNet-pretrained ResNet-50 fine-tuned on two classes, real and generated. The study then evaluated that detector on other CNN generators.”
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
