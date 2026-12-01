import { z } from 'zod';

// THE CONTRACT — public/demo/manifest.json (HANDOFF §6.2).

const unit = z.number().min(0).max(1);

export const generatorSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  seen: z.boolean(),
});

export const detectorSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  aug: z.string(),
});

export const sampleSchema = z.object({
  id: z.string().min(1),
  src: z.string().min(1),
  label: z.enum(['real', 'fake']),
  generator: z.string().nullable(),
  condition: z.string().min(1),
  scores: z.record(z.string(), unit),
});

export const metricSchema = z.object({
  detector: z.string().min(1),
  generator: z.string().min(1),
  condition: z.string().min(1),
  acc: unit,
  ap: unit,
  n: z.number().int().positive().optional(),
});

export const manifestSchema = z
  .object({
    version: z.literal(1),
    mock: z.boolean().optional(),
    evaluation: z.object({
      trainingGenerator: z.string().min(1),
      referenceGenerator: z.string().min(1),
      rows: z.number().int().positive(),
      score: z.string().min(1),
    }).optional(),
    generators: z.array(generatorSchema).min(1),
    detectors: z.array(detectorSchema).min(1),
    conditions: z.array(z.string().min(1)).min(1),
    samples: z.array(sampleSchema).min(1),
    metrics: z.array(metricSchema),
    armsRace: z.array(z.unknown()),
  })
  .superRefine((m, ctx) => {
    const gens = new Set(m.generators.map((g) => g.id));
    if (m.evaluation && !gens.has(m.evaluation.referenceGenerator))
      ctx.addIssue({code: 'custom', path: ['evaluation', 'referenceGenerator'], message: 'unknown generator id'});
    const dets = new Set(m.detectors.map((d) => d.id));
    const conds = new Set(m.conditions);
    m.samples.forEach((s, i) => {
      const at = (...p: (string | number)[]) => ['samples', i, ...p];
      if (s.label === 'real' && s.generator !== null)
        ctx.addIssue({ code: 'custom', path: at('generator'), message: 'must be null for real samples' });
      if (s.label === 'fake' && (s.generator === null || !gens.has(s.generator)))
        ctx.addIssue({ code: 'custom', path: at('generator'), message: 'unknown generator id' });
      if (!conds.has(s.condition))
        ctx.addIssue({ code: 'custom', path: at('condition'), message: `not in conditions` });
      for (const d of dets)
        if (!(d in s.scores)) ctx.addIssue({ code: 'custom', path: at('scores', d), message: 'missing score' });
      for (const d of Object.keys(s.scores))
        if (!dets.has(d)) ctx.addIssue({ code: 'custom', path: at('scores', d), message: 'unknown detector id' });
    });
    m.metrics.forEach((r, i) => {
      if (!dets.has(r.detector))
        ctx.addIssue({ code: 'custom', path: ['metrics', i, 'detector'], message: 'unknown detector id' });
      if (!gens.has(r.generator))
        ctx.addIssue({ code: 'custom', path: ['metrics', i, 'generator'], message: 'unknown generator id' });
      if (!conds.has(r.condition))
        ctx.addIssue({ code: 'custom', path: ['metrics', i, 'condition'], message: 'not in conditions' });
    });
  });

export type Manifest = z.infer<typeof manifestSchema>;
export type Sample = z.infer<typeof sampleSchema>;
export type Metric = z.infer<typeof metricSchema>;

export function generatorPair(manifest?: Manifest) {
  const referenceId = manifest?.evaluation?.referenceGenerator;
  const primary = manifest?.generators.find(g => referenceId ? g.id === referenceId : g.seen);
  const comparison = manifest?.generators.find(g => referenceId ? g.id !== referenceId : !g.seen);
  return [primary, comparison] as const;
}

export interface ManifestIssue {
  path: string;
  message: string;
}

export function validateManifest(
  data: unknown,
): { ok: true; manifest: Manifest } | { ok: false; issues: ManifestIssue[] } {
  const r = manifestSchema.safeParse(data);
  if (r.success) return { ok: true, manifest: r.data };
  return {
    ok: false,
    issues: r.error.issues.map((i) => ({
      path: i.path.length ? i.path.map(String).join('.') : '(root)',
      message: i.message,
    })),
  };
}
