// All on-screen copy (English). Paper A fields must be copied from assets/paper.pdf, not typed from memory.
// Empty string = not filled yet: renders "—" (and TODO_FROM_PDF in debug mode).

export const en = {
  title: 'The Forger & The Detective',
  thesis:
    "A GAN trains a detective alongside its forger. The real world doesn't — it meets forgers it has never seen.",
  // S1 info lines (ADDENDUM_01 §E1). Title/authors/affiliation from assets/paper.pdf page 1;
  // venue and arXiv date from ADDENDUM_01 §B; `why` supplied by the user.
  paperA: {
    title: 'Analyzing and Improving the Image Quality of StyleGAN',
    authors: 'Tero Karras, Samuli Laine, Miika Aittala, Janne Hellsten, Jaakko Lehtinen, Timo Aila',
    affiliation: 'NVIDIA',
    venue: 'CVPR 2020',
    arxiv: 'arXiv, Dec 2019',
    why: 'The face generator behind our demo.',
  },
  // S2 polaroid caption (HANDOFF §4.7).
  s2: {
    caption: 'G(z) — generated, not photographed.',
    cues: [
      { title: 'The forger', line: 'Start with random numbers. The generator turns them into a face.' },
      { title: 'The detective', line: 'The discriminator learns to tell real examples from generated ones.' },
    ],
  },
  s3a: {
    title: 'One image, two goals',
    generator: 'G · Generator',
    discriminator: 'D · Discriminator',
    goal: 'G wants D to score it as real.',
    answer: 'D scores it as fake.',
    stamp: 'FAKE',
    feedback: 'D’s score gives G feedback for the next training step.',
    generated: 'Generated face',
  },
  s3c: {
    title: 'Can a GAN learn where the real examples are?',
    target: 'Real examples',
    generated: 'Generated examples',
    detector: 'How real D thinks each number looks',
    more: 'More common',
    numberLine: 'Number line',
    realScore: 'Looks real',
    fakeScore: 'Looks fake',
    beats: [
      { title: 'Start with a bad guess', line: 'Imagine every image is just a number. G starts out making numbers mostly to the left. The real numbers cluster to the right.' },
      { title: 'D gives G feedback', line: 'D learns to give higher realness scores near the real examples. G adjusts to make numbers that D is more likely to accept.' },
      { title: 'Watch the orange curve move', line: 'After training, the orange curve nearly overlaps the grey target. D has a harder time telling the two sets apart.' },
    ],
    controls: '→ Next beat  ·  Space Train one batch',
    unavailable: 'Training replay unavailable.',
  },
  // S3d card 4 (ADDENDUM_01 §E2). "attribute", per the final abstract: path length regularization
  // makes the generator easier to invert, so a generated image can be attributed to a network.
  s3d: {
    card4: {
      title: 'Path length regularization, no progressive growing',
      line: 'The generator becomes easier to invert, so a generated image can be reliably attributed to a particular network.',
    },
  },
  // S4 handoff (HANDOFF §4.6 + ADDENDUM_01 §E3): line, click-free caption, then the ink-flood line.
  s4: {
    line: 'It fools the detective it trained with.',
    caption: 'Three weeks later, Wang et al. tested it.',
    flood: '…who catches it in the wild?',
  },
  // S5 title card, Part B (ADDENDUM_01 §E4).
  s5: {
    dossier: 'Detector case file',
    title: 'CNN-generated images are surprisingly easy to spot… for now',
    citation: 'Wang et al., CVPR 2020 (oral)',
    arxiv: 'arXiv 1912.11035',
  },
  // S6 last line, Part B (ADDENDUM_01 §E5). Static text, then straight into the demo.
  s6: {
    sorter: {
      real: 'Real images',
      progan: 'ProGAN fakes',
      training: 'Training',
      locked: 'Weights frozen',
      detector: 'ResNet-50',
      testing: 'Testing on unseen generators',
      examples: ['StyleGAN', 'BigGAN', 'CycleGAN'],
    },
    augmentationFigure: 'Figure 5 · Robustness to blur and JPEG',
    frequencyFigure: 'Figure 7 · Average frequency patterns across datasets',
    beats: [
      { title: 'Can a detector trained on one generator catch others?', line: 'Train on ProGAN. Evaluate on other CNN generators.' },
      { title: 'Training the detective', line: 'Fine-tune an ImageNet-pretrained ResNet-50 on real and ProGAN-generated images.' },
      { title: 'Blur + JPEG', line: 'Add Gaussian blur and JPEG compression during training to help the detector handle post-processing.' },
      { title: 'Cross-generator generalization', line: 'Table 2 · Average precision across CNN generators' },
      { title: 'Surprisingly easy to spot… for now', line: 'The detector can generalize across CNN generators, especially with the right training data and augmentation.' },
    ],
    last: 'These detectors were built for CNN generators. Newer generators work differently: diffusion.',
  },
  // S8 wrap footnote (ADDENDUM_01 §E6). Small, but ≥ 18 px.
  s8: {
    title: 'Thank you / Questions',
    limit: 'These measurements cover the generators and image conditions in this experiment.',
    measuredEthics: 'Generated faces are synthetic. Real photos are dataset samples.',
    ethics: 'All faces shown are synthetic; no real person’s photo was altered.',
    footnote: 'Later work: Ricker et al. 2022 (arXiv 2210.14571); Bernabeu-Pérez et al. 2024 (arXiv 2409.14128).',
  },
  // Appendix B additions (ADDENDUM_01 §E7). Presenter notes only, never on a slide.
  qa: [
    {
      q: "Aren't these papers outdated?",
      a: 'They are the classic baselines (Dec 2019, CVPR 2020). Diffusion models now lead image synthesis, StyleGAN2 is still used in some fields, and GAN-trained detectors often miss diffusion images. Our demo tests exactly that gap.',
    },
    {
      q: 'Does Wang et al. say detectors always work?',
      a: 'No: it shows generalization across CNN generators is possible with augmentation, and the title says "for now".',
    },
    {
      q: 'Why were the two papers a pair?',
      a: 'Three weeks apart; Paper B tested StyleGAN2.',
    },
  ],
  demo: {
    header: 'Catch the fake',
    replay: 'Replay',
    source: 'Source',
    condition: 'Condition',
    detector: 'Detector',
    gauge: 'Chance it is fake',
    gaugeReal: 'Real',
    gaugeFake: 'Fake',
    accuracy: 'Accuracy at threshold 0.5',
    seenRow: 'Seen',
    unseenRow: 'Unseen',
    humans: 'Room vs detector',
    real: 'Real photo',
    seen: 'in training',
    unseen: 'never seen',
    humansLabel: 'Room',
    machineLabel: 'Detector',
    idle: 'Press 1 to scan',
    /** Display names for manifest condition ids; unknown ids show as-is. */
    conditions: { clean: 'Clean', jpeg75: 'JPEG 75', 'blur1.0': 'Blur 1.0' } as Record<string, string>,
  },
} as const;
