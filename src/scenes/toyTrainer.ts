export type ToyFrame = { generated: number[]; detector: number[] };
export const bins = Array.from({ length: 81 }, (_, i) => -4 + i / 10);
export const target = bins.map(x => Math.exp(-0.5 * ((x - 0.8) / 0.7) ** 2) / (0.7 * Math.sqrt(2 * Math.PI)));
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

export function toyTrainer() {
  let seed = 1945;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) + 0.5) / 4294967296;
  const normal = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
  const weights = Array.from({length: 8}, () => ({ a: normal(), b: normal(), c: normal() * 0.15 }));
  let bias = 0;
  let scale = 0.7;
  let offset = -1.2;
  const generate = (z: number) => 4 * Math.tanh((scale * z + offset) / 4);
  const classify = (x: number) => sigmoid(bias + weights.reduce((sum, w) => sum + w.c * Math.tanh(w.a * x + w.b), 0));
  function snapshot(): ToyFrame {
    const generated = bins.map(x => {
      if (Math.abs(x) >= 4) return 0;
      const latent = (4 * Math.atanh(x / 4) - offset) / scale;
      return Math.exp(-0.5 * latent ** 2) / (scale * (1 - (x / 4) ** 2) * Math.sqrt(2 * Math.PI));
    });
    return { generated, detector: bins.map(classify) };
  }
  function step(): ToyFrame {
    for (let i = 0; i < 64; i++) {
      const real = i % 2 === 0;
      const x = real ? 0.8 + 0.7 * normal() : generate(normal());
      const error = classify(x) - Number(real);
      bias -= 0.025 * error;
      for (const w of weights) {
        const h = Math.tanh(w.a * x + w.b);
        const derivative = error * w.c * (1 - h * h);
        w.a -= 0.025 * derivative * x;
        w.b -= 0.025 * derivative;
        w.c -= 0.025 * error * h;
      }
    }
    let mean = 0;
    let spread = 0;
    for (let i = 0; i < 64; i++) {
      const z = normal();
      const x = generate(z);
      const slope = weights.reduce((sum, w) => sum + w.c * w.a * (1 - Math.tanh(w.a * x + w.b) ** 2), 0);
      const gradient = (classify(x) - 1) * slope * (1 - (x / 4) ** 2);
      mean += gradient / 64;
      spread += gradient * z / 64;
    }
    offset -= 0.075 * mean;
    scale = Math.max(0.12, Math.min(2, scale - 0.075 * spread));
    return snapshot();
  }
  return { step, snapshot };
}
