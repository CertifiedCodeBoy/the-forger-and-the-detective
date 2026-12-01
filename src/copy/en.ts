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
    header: 'THE FORGER & THE DETECTIVE',
    replay: 'REPLAY',
    source: 'SOURCE',
    condition: 'CONDITION',
    detector: 'DETECTOR',
    gauge: 'P(fake)',
    accuracy: 'ACCURACY',
    humans: 'HUMANS vs MACHINE',
    real: 'Real',
    seen: '✓ seen',
    unseen: '✗ unseen',
    humansLabel: 'Humans',
    machineLabel: 'Machine',
  },
} as const;
