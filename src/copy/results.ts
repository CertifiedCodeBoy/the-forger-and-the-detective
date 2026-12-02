// Paper A results, copied from docs/papers/stylegan2_1912.04958.pdf, Table 1 (FFHQ 1024×1024,
// config A "Baseline StyleGAN" and config F "StyleGAN2"). Never type a figure from memory.
// Missing value → UI shows "—".

export interface PaperResult {
  label: string;
  value: number | null;
  unit?: string;
}

/** FID on FFHQ faces (lower is better). */
export const results: PaperResult[] = [
  { label: 'StyleGAN', value: 4.4 },
  { label: 'StyleGAN2', value: 2.84 },
];
