const canvasWidth = 320;
const canvasHeight = 346;
const photoLeft = 66;
const photoTop = 88;
const photoWidth = 188;
const photoHeight = 213;

export const burnCanvasSize = { width: canvasWidth, height: canvasHeight };

const edgePoints = Array.from({ length: 25 }, (_, i) => i / 24);
const flicker = (x: number) => (Math.sin(x) + Math.sin(x * 1.73 + 1.1) * 0.46) / 1.46;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

function edge(x: number, progress: number): number {
  const irregularity = 0.045 * Math.sin(x * 37 + progress * 12) + 0.023 * Math.sin(x * 91 - progress * 18);
  const cornerFirst = 0.27 * (x - 0.5);
  const envelope = Math.sin(Math.PI * progress) ** 0.64;
  return clamp(1 - progress + envelope * (irregularity + cornerFirst));
}

export function drawPrintBurn(print: HTMLElement, canvas: HTMLCanvasElement, progress: number, time: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  if (progress <= 0 || progress >= 1) {
    print.style.clipPath = 'none';
    print.style.opacity = progress >= 1 ? '0' : '1';
    return;
  }

  print.style.opacity = '1';
  const points = edgePoints.map(x => [x * 100, edge(x, progress) * 100] as const).reverse();
  print.style.clipPath = 'polygon(0 0,100% 0,' + points.map(([x, y]) => x + '% ' + y + '%').join(',') + ')';
  const heat = Math.min(1, progress * 5, (1 - progress) * 5);

  // Charred paper follows the same irregular front as the clipping edge.
  const track = (offset: number) => {
    ctx.beginPath();
    edgePoints.forEach((x, i) => {
      const y = photoTop + edge(x, progress) * photoHeight + offset;
      if (i === 0) ctx.moveTo(photoLeft, y);
      else ctx.lineTo(photoLeft + x * photoWidth, y);
    });
  };
  ctx.save();
  ctx.globalAlpha = heat * 0.86;
  ctx.strokeStyle = '#281612';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  track(-4);
  ctx.stroke();
  ctx.strokeStyle = '#f57c24';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#ed4c0c';
  ctx.shadowBlur = 6;
  track(-1);
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < 13; i++) {
    const pos = 0.04 + i * 0.077;
    const ys = edge(pos, progress);
    const x = photoLeft + pos * photoWidth;
    const y = photoTop + ys * photoHeight + 1;
    const movement = flicker(time * (13 + i % 4) + i * 8.7);
    const height = (16 + 50 * ((movement + 1) * 0.5) ** 1.6) * heat;
    const width = 5 + 8 * (0.5 + 0.5 * flicker(i * 14.4 + time * 10));
    const bend = 26 * flicker(time * 16 + i * 5);
    if (ys < 0.01 || height < 2) continue;

    const gradient = ctx.createLinearGradient(x, y, x + bend * 0.5, y - height);
    gradient.addColorStop(0, 'rgba(255,234,163,.96)');
    gradient.addColorStop(0.23, 'rgba(255,186,64,.95)');
    gradient.addColorStop(0.58, 'rgba(243,92,23,.78)');
    gradient.addColorStop(0.88, 'rgba(172,41,11,.35)');
    gradient.addColorStop(1, 'rgba(129,33,20,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(x - width, y);
    ctx.bezierCurveTo(x - width * 1.7, y - height * 0.35, x + bend * 0.75 - 7, y - height * 0.8, x + bend, y - height);
    ctx.bezierCurveTo(x + bend * 0.39 + 13, y - height * 0.57, x + width * 1.1, y - height * 0.38, x + width, y + 1);
    ctx.closePath();
    ctx.fill();
  }

  // Small detached sparks and a soft smoke trail rise away from the edge.
  for (let i = 0; i < 14; i++) {
    const pos = ((i * 37) % 97) / 97;
    const age = (time * (1.2 + (i % 4) * 0.18) + i * 0.38) % 1;
    const x = photoLeft + pos * photoWidth + 24 * age * flicker(i * 3);
    const y = photoTop + edge(pos, progress) * photoHeight - age * 108;
    if (i % 4 === 0) {
      const radius = 7 + age * 21;
      const smoke = ctx.createRadialGradient(x, y, 0, x, y, radius);
      smoke.addColorStop(0, 'rgba(55,42,38,' + (0.13 * heat * (1 - age)) + ')');
      smoke.addColorStop(1, 'rgba(55,42,38,0)');
      ctx.fillStyle = smoke;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    } else {
      ctx.fillStyle = 'rgba(218,89,22,' + (0.82 * heat * (1 - age)) + ')';
      ctx.beginPath();
      ctx.arc(x, y, 1.1 + (1 - age) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
