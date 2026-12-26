type Context = CanvasRenderingContext2D;
type Knots = readonly [x: number, height: number][];

const west: Knots = [
  [0, 0.77],
  [0.051, 0.88],
  [0.08, 0.72],
  [0.105, 0.65],
  [0.128, 0.71],
  [0.147, 0.57],
  [0.17, 0.49],
  [0.184, 0.52],
  [0.2, 0.31],
  [0.231, 0.19],
  [0.24, 0.08],
  [0.277, 0.03],
  [0.315, 0],
];
const east: Knots = [
  [0, 0.6],
  [0.028, 0.75],
  [0.052, 0.68],
  [0.09, 0.93],
  [0.106, 0.78],
  [0.134, 0.72],
  [0.15, 0.55],
  [0.164, 0.58],
  [0.195, 0.3],
  [0.213, 0.28],
  [0.238, 0.09],
  [0.254, 0.035],
  [0.29, 0],
];
const coast: Knots = [
  [0, 0.69],
  [0.037, 0.61],
  [0.067, 0.4],
  [0.092, 0.35],
  [0.15, 0.065],
  [0.176, 0.04],
  [0.19, 0],
];
const distant: Knots = [
  [0, 0.32],
  [0.16, 0.44],
  [0.21, 0.25],
  [0.246, 0.07],
  [0.265, 0.16],
  [0.29, 0.11],
  [0.318, 0.065],
  [0.343, 0.115],
  [0.374, 0.062],
  [0.408, 0.074],
  [0.431, 0.042],
  [0.48, 0],
];

function ridge(
  ctx: Context,
  w: number,
  h: number,
  line: number,
  knots: Knots,
  top: string,
  bottom: string,
  random: () => number,
  snow = false,
) {
  const samples = Math.round(w * knots.at(-1)![0] * 1.5);
  const heights = new Float32Array(samples + 1);
  let n = 1;
  for (let i = 0; i <= samples; i++) {
    const x = (i * knots.at(-1)![0]) / Math.max(1, samples);
    while (n < knots.length - 1 && x > knots[n]![0]) n++;
    const [from, a] = knots[n - 1]!;
    const [to, b] = knots[n]!;
    heights[i] = h * (a + ((x - from) * (b - a)) / (to - from));
  }
  for (let step = 28; step >= 1; step = Math.floor(step / 2)) {
    let from = 0;
    let to = 0;
    for (let i = 0; i < samples; i++) {
      if (!(i % step)) {
        from = to;
        to = (random() - 0.5) * 1.5 * step ** 0.8;
      }
      heights[i] += (from + ((to - from) * (i % step)) / step) * Math.min(1, heights[i]! / 30);
    }
  }
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, line);
  for (let i = 0; i <= samples; i++) ctx.lineTo(i / 1.5, line - heights[i]!);
  ctx.closePath();
  const light = ctx.createLinearGradient(0, line - h, 0, line);
  light.addColorStop(0, top);
  light.addColorStop(1, bottom);
  ctx.fillStyle = light;
  ctx.fill();
  ctx.clip();
  for (let pass = 0; pass < (snow ? 3 : 1); pass++) {
    for (let i = 0; i < samples; i += 1 + Math.floor(random() * 3)) {
      const x = i / 1.5;
      const y = line - heights[i]!;
      const length = heights[i]! * (0.13 + random() * 0.79);
      const lit = heights[i]! > heights[Math.min(i + 5, samples)]!;
      if (pass > 0 && (!lit || heights[i]! < h * (0.34 + random() * 0.4))) continue;
      const run = length * (random() * 0.6 - 0.17);
      ctx.beginPath();
      ctx.moveTo(x, y);
      const extent = pass === 0 ? 1 : random() * 0.43;
      for (let j = 1; j < 10; j++) {
        const t = (j / 10) * extent;
        ctx.lineTo(x + run * t + random() * 3, y + t * length);
      }
      ctx.lineTo(x + (pass ? 1 + random() * 2 : 4 + random() * 9), y);
      ctx.fillStyle = pass ? "#f9e2cd4f" : lit ? "#ffd2ad1a" : "#06192920";
      ctx.fill();
    }
  }
  ctx.restore();
}

export function mountains(ctx: Context, w: number, h: number, line: number, random: () => number) {
  const height = Math.min(h * 0.26, w * 0.325);
  for (const right of [false, true]) {
    ctx.save();
    if (right) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ridge(ctx, w, height * (right ? 0.49 : 0.63), line, distant, "#764e5a", "#bc7660", random);
    ridge(ctx, w * 0.87, height * 0.8, line, right ? west : east, "#63556a", "#ab7064", random, true);
    ridge(ctx, w * 0.86, height, line, right ? east : west, "#304459", "#714f58", random, true);
    ridge(
      ctx,
      w * (right ? 1.2 : 1.05),
      height * (right ? 0.95 : 1.1),
      line + h * 0.015,
      coast,
      "#142538",
      "#1c3546",
      random,
    );
    ctx.restore();
  }
}
