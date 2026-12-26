import { mountains } from "./ridges";
import { horizon } from "./sunPath";

type Context = CanvasRenderingContext2D;

function sheet(w: number, h: number, density: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * density);
  canvas.height = Math.ceil(h * density);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(canvas.width / w, canvas.height / h);
  return ctx;
}

function grain(ctx: Context, random: () => number) {
  const tile = sheet(192, 192, 1);
  const pixels = tile.createImageData(192, 192);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = random() < 0.5 ? 0 : 255;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
    pixels.data[i + 3] = Math.floor(random() * 8);
  }
  tile.putImageData(pixels, 0, 0);
  ctx.save();
  ctx.resetTransform();
  ctx.fillStyle = ctx.createPattern(tile.canvas, "repeat")!;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

function cirrus(ctx: Context, w: number, line: number, random: () => number) {
  for (let i = 0; i < 48; i++) {
    const origin = w * (random() * 1.35 - 0.34);
    const base = line * (0.2 + random() * 0.78);
    const length = w * (0.08 + random() * 0.46);
    const spread = Math.min(w * 0.086, (line - base) * 0.15);
    const slope = (random() - 0.5) * spread * 1.5;
    const curl = (random() - 0.5) * spread * 0.8;
    const wind = (t: number) => base + t * slope + t * (1 - t) * curl * 4;
    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      for (let j = 0; j < 42; j++) {
        const t = random();
        const x = origin + length * t;
        const radius = random() * (1 - Math.abs(t - 0.5) * 2);
        const y = wind(t) + (random() - 0.5) * spread * radius;
        const fraction = (0.13 + 0.36 * random()) * radius;
        const size = length * fraction;
        const lift = wind(t + fraction) - wind(t);
        const thickness = 0.45 + random() * radius * spread * 0.12;
        if (size < 2 || thickness < 0.65) continue;
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + size * 0.6, y + lift * 0.6 - thickness, x + size, y + lift);
        ctx.quadraticCurveTo(x + size * 0.3, y + lift * 0.3 + thickness, x, y);
      }
      ctx.fillStyle = i % 3 ? "#ffdbc10d" : "#091e3010";
      ctx.fill();
    }
  }
}

function water(ctx: Context, w: number, h: number, line: number, random: () => number) {
  for (let n = 0; n < 2; n++) {
    ctx.fillStyle = n ? "#ffdcac25" : "#091c36a0";
    for (let i = 0; i < w * 3; i++) {
      const depth = random() ** 2;
      const y = line + depth * (h - line);
      const length = 1 + random() * (6 + depth * 50);
      const x = random() * (w + length) - length;
      ctx.fillRect(x, y, length, 0.3 + random() * depth * (n ? 0.9 : 2.3));
    }
  }
}

function village(ctx: Context, w: number, h: number, line: number, random: () => number) {
  const scale = Math.max(0.55, Math.min(1.35, w / 900));
  for (let i = 0; i < 34; i++) {
    const x = (i < 22 ? 0.06 + random() * 0.05 : 0.907 + random() * 0.05) * w;
    const roof = line + h * (0.01 - random() * 0.024);
    const size = scale * (1.4 + random() * 1.6);
    ctx.fillStyle = "#0c2435";
    ctx.fillRect(x, roof, size * 2.2, size);
    ctx.fillStyle = "#ffd195db";
    ctx.fillRect(x + size / 3, roof + size / 3, scale * 1.1, scale);
    for (let f = 0; f < 7; f++) {
      ctx.fillStyle = "#ffad5148";
      ctx.fillRect(x + random() * 3, line + h * (0.02 + random() * 0.035), 1 + random() * 2, 0.8);
    }
  }
}

function boat(ctx: Context, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#10212c";
  ctx.strokeStyle = "#1c2630";
  ctx.beginPath();
  ctx.moveTo(-22, -6);
  ctx.quadraticCurveTo(-15, -4, 21, -5);
  ctx.lineTo(18, 0);
  ctx.lineTo(-16, 0);
  ctx.fill();
  ctx.fillRect(-2, -10, 11, 6);
  ctx.fillRect(-4, -11, 14, 1);
  ctx.fillRect(1, -25, 1, 15);
  ctx.fillRect(-2, -21, 7, 1);
  ctx.fillStyle = "#ffe3a5";
  ctx.fillRect(-1, -9, 2, 2);
  ctx.fillRect(2, -9, 2, 2);
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(-20, -6);
  ctx.lineTo(1, -23);
  ctx.lineTo(18, -5);
  ctx.stroke();
  ctx.fillStyle = "#12263880";
  ctx.fillRect(-17, 1, 35, 1.7);
  ctx.fillRect(-21, 5, 27, 0.8);
  ctx.fillRect(-3, 7, 22, 1);
  ctx.restore();
}

export function landscape(width: number, height: number, ratio: number) {
  const line = height * horizon;
  const offset = line - 0.3 * height;
  const level = line + height * 0.015;
  const density = Math.min(ratio, 2000 / width, 1800 / height);
  const land = sheet(width, level - offset, density);
  const lights = sheet(width, height, density);
  let seed = 1926;
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  cirrus(lights, width, line, random);
  land.translate(0, -offset);
  mountains(land, width, height, line, random);
  // Start at the open water. The projecting headlands occlude their own first few reflected rows.
  for (let i = 0; i < height * 0.21; i++) {
    const depth = i / (height * 0.21);
    const row = Math.max(0, (line - offset) * density * (1 - depth) - 2);
    const shift = (random() - 0.5) * (3 + 28 * depth);
    lights.globalAlpha = 0.58 * (1 - depth);
    lights.drawImage(land.canvas, 0, row, land.canvas.width, 2, shift, line + i, width, 1.15);
  }
  lights.globalAlpha = 1;
  water(lights, width, height, line, random);
  lights.drawImage(land.canvas, 0, offset, width, level - offset);
  land.canvas.width = land.canvas.height = 0;
  village(lights, width, height, line, random);
  boat(lights, width * 0.642, height * 0.626, Math.max(0.42, Math.min(1.2, width / 1240)));
  grain(lights, random);
  const edge = lights.createRadialGradient(
    width * 0.5,
    line,
    0,
    width * 0.5,
    line,
    Math.max(width, height) * 0.62,
  );
  edge.addColorStop(0, "#03152400");
  edge.addColorStop(0.7, "#03152426");
  edge.addColorStop(1, "#03152480");
  lights.fillStyle = edge;
  lights.fillRect(0, 0, width, height);
  return {
    width,
    height,
    ratio,
    paint(ctx: Context, altitude: number) {
      ctx.drawImage(lights.canvas, 0, 0, width, height);
      if (altitude < 0) {
        ctx.globalAlpha = Math.min(1, -altitude / 8);
        const dusk = ctx.createLinearGradient(0, offset, 0, height);
        dusk.addColorStop(0, "#11193500");
        dusk.addColorStop(0.41, "#11193571");
        dusk.addColorStop(0.78, "#07142100");
        ctx.fillStyle = dusk;
        ctx.fillRect(0, offset, width, height - offset);
        ctx.globalAlpha = 1;
      }
    },
    dispose() {
      lights.canvas.width = lights.canvas.height = 0;
    },
  };
}
