// All on-screen copy (English). Paper A fields must be copied from assets/paper.pdf, not typed from memory.
// Empty string = not filled yet: renders "—" (and TODO_FROM_PDF in debug mode).

export const en = {
  title: 'The Forger & The Detective',
  thesis:
    "A GAN trains a detective alongside its forger. The real world doesn't — it meets forgers it has never seen.",
  // Copied from assets/paper.pdf page 1 (arXiv v2 header). Authors left out on purpose; `why` still to fill.
  paperA: {
    title: 'Analyzing and Improving the Image Quality of StyleGAN',
    venue: 'arXiv:1912.04958v2 [cs.CV]',
    year: '2020',
    why: '',
  },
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
