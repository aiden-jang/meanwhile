import type { TrailSite } from "./projection";

type Context = CanvasRenderingContext2D;
type Ridge = readonly [number, number][];

function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function plate(width: number, height: number, density: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * density));
  canvas.height = Math.max(1, Math.round(height * density));
  const ctx = canvas.getContext("2d")!;
  ctx.scale(canvas.width / width, canvas.height / height);
  return ctx;
}

function haze(ctx: Context, x: number, y: number, w: number, h: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const paint = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  paint.addColorStop(0, color);
  paint.addColorStop(1, color.slice(0, 7) + "00");
  ctx.fillStyle = paint;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function grain(ctx: Context, width: number, height: number) {
  const rand = randomStream(4682);
  const tile = plate(173, 127, 1);
  const image = tile.createImageData(173, 127);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = rand() > 0.5 ? 255 : 0;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
    image.data[i + 3] = Math.floor(rand() * (value === 0 ? 27 : 7));
  }
  tile.putImageData(image, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile.canvas, "repeat")!;
  ctx.fillRect(0, 0, width, height);
}

export function nightPlate(width: number, height: number, site: TrailSite) {
  const ctx = plate(width, height, Math.min(1, 1600 / width, 1800 / height));
  const arctic = site === "north";
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.86);
  sky.addColorStop(0, arctic ? "#030914" : "#090915");
  sky.addColorStop(0.42, arctic ? "#07172c" : "#10162f");
  sky.addColorStop(0.72, arctic ? "#11354c" : "#323557");
  sky.addColorStop(0.91, arctic ? "#4e7d85" : "#96686f");
  sky.addColorStop(1, arctic ? "#ddaa79" : "#ffbc83");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  const glow = arctic ? 0.63 : 0.35;
  haze(ctx, width * glow, height * 0.85, width * 0.44, height * 0.32, arctic ? "#ffd4a04a" : "#ea91ab52");
  haze(
    ctx,
    width * (1 - glow),
    height * 0.73,
    width * 0.68,
    height * 0.63,
    arctic ? "#0477923d" : "#2974a937",
  );
  haze(ctx, width * glow, height * 0.83, width * 0.32, height * 0.11, "#ffbc73a3");
  grain(ctx, width, height);
  return ctx.canvas;
}

const fjord: Ridge = [
  [0, 0.681],
  [0.072, 0.637],
  [0.124, 0.654],
  [0.175, 0.7],
  [0.21, 0.677],
  [0.248, 0.716],
  [0.292, 0.7],
  [0.365, 0.751],
  [0.444, 0.738],
  [0.495, 0.765],
  [0.543, 0.751],
  [0.594, 0.78],
  [0.66, 0.75],
  [0.701, 0.7],
  [0.746, 0.721],
  [0.819, 0.63],
  [0.852, 0.645],
  [0.867, 0.624],
  [0.927, 0.684],
  [1, 0.634],
];
const cordillera: Ridge = [
  [0, 0.674],
  [0.066, 0.688],
  [0.108, 0.664],
  [0.125, 0.681],
  [0.198, 0.717],
  [0.294, 0.751],
  [0.33, 0.768],
  [0.41, 0.73],
  [0.46, 0.757],
  [0.512, 0.705],
  [0.552, 0.711],
  [0.592, 0.65],
  [0.613, 0.664],
  [0.642, 0.617],
  [0.656, 0.644],
  [0.683, 0.667],
  [0.707, 0.692],
  [0.786, 0.732],
  [0.851, 0.663],
  [0.88, 0.684],
  [0.936, 0.653],
  [1, 0.68],
];

function profile(points: Ridge, width: number, height: number, random: () => number) {
  const ys: number[] = [];
  function split(x: number, y: number, u: number, v: number, spread: number) {
    if (u - x <= 1) {
      ys[x] = y;
      return;
    }
    const m = Math.floor((x + u) / 2);
    const n = y + ((v - y) * (m - x)) / (u - x) + (random() - 0.5) * spread;
    split(x, y, m, n, spread * 0.64);
    split(m, n, u, v, spread * 0.64);
  }
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1]!,
      [u, v] = points[i]!;
    split(Math.round(x * width), y * height, Math.round(u * width), v * height, height * 0.028);
  }
  ys[Math.round(width)] = points.at(-1)![1] * height;
  return ys;
}

function shape(ctx: Context, ridge: number[], height: number) {
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let i = 0; i < ridge.length; i++) ctx.lineTo(i, ridge[i]!);
  ctx.lineTo(ridge.length, height);
  ctx.closePath();
}

function snow(ctx: Context, ridge: number[], height: number, random: () => number) {
  // Sample the profile at different scales down the face. Break up the
  // silhouette's long shadows with successively finer folds in the rock.
  const width = ridge.length - 1;
  const top = Math.floor(Math.min(...ridge));
  const depth = Math.ceil(0.76 * height - top);
  if (!width || depth <= 0) return;
  const tile = plate(width, depth, 1);
  const img = tile.createImageData(width, depth);
  const at = (x: number) => ridge[Math.max(0, Math.min(width, Math.round(x)))]!;
  for (let x = 0; x < width; x++) {
    const start = Math.ceil(ridge[x]! - top);
    const aspect = 0.44 * Math.sin(x * 0.047) + 0.32 * Math.cos(x * 0.021);
    for (let y = start; y < depth; y++) {
      const distance = y - start;
      const u =
        x + distance * aspect + 1.5 * Math.sin(y * 0.32 + x * 0.29) + 6 * Math.sin(x * 0.11 - y * 0.057);
      const v = u + random() * 1.6;
      const slope = (at(v + 3) - at(v - 3)) / 6 + (at(u + 13) - at(u - 13)) / 25;
      const facet = 0.32 + 0.45 * Math.abs(Math.sin(u * 0.33 + y * 0.03)) + 0.24 * random();
      const falloff = Math.max(0, 1 - distance / (height * 0.102)) * (1 - y / depth);
      const light = Math.min(1, Math.max(0.06, 0.28 + slope * 0.5)) * facet;
      const i = (y * width + x) * 4;
      img.data[i] = 179;
      img.data[i + 1] = 206;
      img.data[i + 2] = 255;
      img.data[i + 3] = 138 * light * falloff;
    }
  }
  tile.putImageData(img, 0, 0);
  ctx.drawImage(tile.canvas, 0, top);
}

export function mountainPlate(width: number, height: number, site: TrailSite, density: number) {
  const top = Math.floor(0.56 * height);
  const ctx = plate(width, height - top, Math.min(density, 2400 / width, 1200 / (height - top)));
  const arctic = site === "north";
  const rand = randomStream(arctic ? 911 : 412);
  ctx.translate(0, -top);
  const far = profile(arctic ? fjord : cordillera, width, height, rand);
  const rock = ctx.createLinearGradient(0, height * 0.635, 0, height * 0.795);
  rock.addColorStop(0, arctic ? "#102036" : "#191930");
  rock.addColorStop(1, arctic ? "#2b4757" : "#45334a");
  ctx.fillStyle = rock;
  shape(ctx, far, height);
  ctx.fill();
  snow(ctx, far, height, rand);
  const near: Ridge = arctic
    ? [
        [0, 0.692],
        [0.072, 0.726],
        [0.19, 0.74],
        [0.286, 0.79],
        [0.52, 0.83],
        [0.65, 0.825],
        [0.85, 0.735],
        [1, 0.71],
      ]
    : [
        [0, 0.686],
        [0.116, 0.727],
        [0.22, 0.765],
        [0.39, 0.82],
        [0.63, 0.806],
        [0.79, 0.76],
        [0.891, 0.73],
        [1, 0.676],
      ];
  const coast = profile(near, width, height, rand);
  shape(ctx, coast, height);
  ctx.fillStyle = arctic ? "#081527" : "#100f20";
  ctx.fill();
  const water = ctx.createLinearGradient(0, height * 0.81, 0, height * 0.97);
  water.addColorStop(0, arctic ? "#1d3245" : "#372638");
  water.addColorStop(1, "#020712");
  ctx.fillStyle = water;
  ctx.fillRect(0, height * 0.81, width, height * 0.19);
  for (let i = 0; i < width * 0.085; i++) {
    const x = width * (arctic ? 0.63 : 0.33) + width * (rand() + rand() - 1) * 0.14;
    const y = height * (0.806 + rand() * 0.004);
    haze(ctx, x, y, 3, 2, "#ffa86d48");
    ctx.fillStyle = rand() > 0.3 ? "#ffd9a6" : "#ffab62";
    ctx.fillRect(x, y, rand() + 0.3, 0.72);
  }
  for (let i = 0; i < width * 0.9; i++) {
    const x = width * (arctic ? 0.63 : 0.33) + width * (rand() + rand() - 1) * 0.18;
    const y = height * (0.811 + 0.042 * rand() ** 2);
    ctx.fillStyle = rand() > 0.7 ? "#ffb67f27" : "#f9e2cf12";
    ctx.fillRect(x, y, 0.3 + rand() * 3, 0.5);
  }
  const bank: Ridge = [
    [0, 0.718],
    [0.108, 0.761],
    [0.231, 0.785],
    [0.39, 0.837],
    [0.526, 0.86],
    [0.776, 0.802],
    [0.944, 0.776],
    [1, 0.743],
  ];
  shape(ctx, profile(bank, width, height, rand), height);
  ctx.fillStyle = "#040a13";
  ctx.fill();
  return { image: ctx.canvas, top };
}
