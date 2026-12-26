type Context = CanvasRenderingContext2D;
const clamp = (x: number) => Math.max(0, Math.min(x, 1));

// Each column is a sample of the sky and its reflection, from blue hour into daylight.
const tones = [
  [0x051021, 0x0b1b31, 0x0a283f, 0x082a43],
  [0x112344, 0x263f64, 0x35617b, 0x246384],
  [0x2f3861, 0x795e75, 0xb98b81, 0x6fa3b4],
  [0x724668, 0xda7772, 0xf4a26d, 0xb3c4bd],
  [0xb15f65, 0xf79967, 0xffcb86, 0xfcdbad],
  [0x4c3655, 0x99535e, 0xbb8163, 0x96acb2],
  [0x1a2842, 0x4c4159, 0x506472, 0x426a7d],
  [0x0a192a, 0x13283a, 0x15354a, 0x0f3447],
  [0x030912, 0x06121d, 0x061423, 0x051722],
];
const keys = [-8, -2, 3, 12];

function tone(i: number, altitude: number) {
  const k = altitude > keys[2]! ? 2 : altitude > keys[1]! ? 1 : 0;
  const t = clamp((altitude - keys[k]!) / (keys[k + 1]! - keys[k]!));
  const a = tones[i]![k]!;
  const b = tones[i]![k + 1]!;
  const channel = (shift: number) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t);
  return "rgb(" + channel(16) + "," + channel(8) + "," + channel(0) + ")";
}

export function atmosphere(ctx: Context, w: number, h: number, line: number, altitude: number) {
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  const y = line / h;
  const stops = [0, y * 0.39, y * 0.7, y * 0.89, y, y + 0.002, y + 0.055, 0.76, 1];
  stops.forEach((stop, i) => gradient.addColorStop(stop, tone(i, altitude)));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

function halo(ctx: Context, x: number, y: number, radius: number, compression: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, compression);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color.slice(0, 7) + "00");
  ctx.fillStyle = gradient;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

function glints(ctx: Context, w: number, h: number, line: number, x: number, phase: number) {
  const spread = Math.min(w * 0.18, h * 0.14);
  const scale = Math.max(0.55, Math.min(1.5, h / 760));
  const count = Math.ceil(Math.min(480, w * 0.72));
  let seed = 175;
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const depth = random() ** 1.65;
      const fade = 1 - clamp((depth - 0.32) / 0.68) ** 2;
      const size = 0.12 + depth * 1.6;
      const pulse = Math.sin(random() * 6.28 + phase * (26 + random() * 60));
      const width = scale * (1 + random() * 12 * size) * (1 + 0.72 * pulse);
      const lateral = (random() + random() - 1) * (0.22 + depth) * (1.9 - 0.68 * band);
      const left = x + spread * lateral - width * 0.5 + size * pulse * 2;
      ctx.rect(left, line + depth * h * 0.335, width * fade, scale * (0.45 + random() * size) * fade);
    }
    ctx.fillStyle = ["#ffa14e72", "#ffdf86ba", "#fff7c6f0"][band]!;
    ctx.fill();
  }
}

export function paintLight(
  ctx: Context,
  w: number,
  h: number,
  line: number,
  sun: { x: number; y: number },
  altitude: number,
  p: number,
) {
  const { x, y } = sun;
  const radius = Math.max(6, Math.min(w * 0.041, h * 0.028));
  const high = clamp((altitude - 3) / 8);
  const light = clamp((altitude + 8.5) / 8.5);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, line);
  ctx.clip();
  ctx.globalAlpha = (0.44 + light * 0.5) * (1 - high * 0.7);
  halo(ctx, x, line, Math.min(w * 0.73, h * 0.9), 0.38, "#ff9d5993");
  ctx.globalAlpha = 0.28 + light * 0.72;
  halo(ctx, x, y, radius * 13, 0.8, "#ffc467d2");
  halo(ctx, x, y, radius * 7, 0.98, "#ffda61b2");
  halo(ctx, x, y, radius * 3, 1, "#fff0abde");
  const disc = ctx.createLinearGradient(x, y - radius, x, y + radius);
  disc.addColorStop(0, "#fffffc");
  disc.addColorStop(1, "#fff1ae");
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, line, w, h - line);
  ctx.clip();
  ctx.globalAlpha = 0.35 + 0.6 * light;
  halo(ctx, x, line, Math.min(w * 0.58, h * 0.6), 0.4, "#ffa04a96");
  if (altitude > -1) {
    ctx.globalAlpha = clamp((altitude + 1) / 2);
    halo(ctx, x, line + Math.min(h * 0.15, line - y), radius * 4.8, 1.85, "#ffb34ba6");
    halo(ctx, x, line, radius * 1.85, 5, "#ffea8edc");
    glints(ctx, w, h, line, x, p);
  }
  ctx.restore();
}
