// Paper A results (FID etc.), filled by the user from assets/paper.pdf. CP3.
// Never type a figure from memory. Missing value → UI shows "—".

export interface PaperResult {
  label: string;
  value: number | null;
  unit?: string;
}

export const results: PaperResult[] = [];
