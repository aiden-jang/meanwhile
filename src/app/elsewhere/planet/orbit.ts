import { earthImages } from "../../../globe/earthImages";
const mapWidth = 2048;
const tilt = (20 * Math.PI) / 180;
const sinTilt = Math.sin(tilt);
const cosTilt = Math.cos(tilt);

type Maps = { terrain: Uint8ClampedArray; lights: Uint8ClampedArray; width: number };

export async function loadOrbitMaps(phone: boolean): Promise<Maps> {
  const width = phone ? mapWidth / 2 : mapWidth;
  const source = document.createElement("canvas");
  source.width = width;
  source.height = width / 2;
  const ctx = source.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("No map canvas");
  async function sample(url: string, stride: number) {
    const image = new Image();
    image.src = url;
    await image.decode();
    ctx!.drawImage(image, 0, 0, width, width / 2);
    const pixels = ctx!.getImageData(0, 0, width, width / 2).data;
    const data = new Uint8ClampedArray((pixels.length / 4) * stride);
    for (let i = 0, j = 0; i < pixels.length; i += 4) {
      data[j++] = pixels[i];
      if (stride === 2) data[j++] = pixels[i + 1];
    }
    return data;
  }
  try {
    const images = earthImages(phone);
    const terrain = await sample(images.terrain, 2);
    const lights = await sample(images.lights, 1);
    return { terrain, lights, width };
  } finally {
    source.width = source.height = 0;
  }
}

// The sun and camera are fixed. Only the longitude lookup moves as the planet turns.
export function orbitFrame(size: number, { terrain, lights, width }: Maps, rgba: Uint8ClampedArray) {
  const mid = size / 2;
  const radius = mid * 0.897;
  const capacity = Math.ceil(Math.PI * (radius + 1) ** 2);
  const offsets = new Uint32Array(capacity);
  const surface = new Uint32Array(capacity);
  const daylight = new Float32Array(capacity);
  const haze = new Float32Array(capacity);
  const mask = width - 1;
  const unit = width / (2 * Math.PI);
  let count = 0;
  for (let row = 0; row < size; row++) {
    const y = (mid - row) / radius;
    for (let col = 0; col < size; col++) {
      const x = (col - mid) / radius;
      const d = x * x + y * y;
      const offset = (col + size * row) * 4;
      if (d >= 1) {
        rgba[offset] = 60;
        rgba[offset + 1] = 152;
        rgba[offset + 2] = 255;
        rgba[offset + 3] = 180 * Math.exp(-41 * (d - 1)) * (0.55 - 0.32 * x + 0.18 * y);
        continue;
      }
      const z = Math.sqrt(1 - d);
      const lat = Math.asin(Math.min(1, cosTilt * y + sinTilt * z));
      const lon = Math.atan2(x, cosTilt * z - sinTilt * y);
      const v = Math.min(width / 2 - 1, Math.floor(width / 4 - lat * unit));
      const u = Math.floor(width * (660 / mapWidth) + lon * unit) & mask;
      offsets[count] = offset;
      surface[count] = v * width + u;
      daylight[count] = Math.pow(Math.max(0.002, -0.77 * x + 0.49 * y + 0.21 * z), 0.52);
      haze[count] = Math.exp(-z * 5.6);
      rgba[offset + 3] = 255;
      count++;
    }
  }
  let previous = -1;
  return (elapsedMs: number) => {
    const turn = Math.round((elapsedMs * 0.019 * width) / mapWidth) & mask;
    if (turn === previous) return false;
    previous = turn;
    for (let i = 0; i < count; i++) {
      const offset = offsets[i];
      const texel = (surface[i] & ~mask) | ((surface[i] + turn) & mask);
      const light = daylight[i];
      const glow = haze[i];
      const city = lights[texel] * Math.max(0, 1 - 7 * light);
      const land = Math.min(1, terrain[texel * 2] * 0.063);
      const relief = terrain[texel * 2] * 0.85 + terrain[texel * 2 + 1] * 0.3;
      rgba[offset] = 3 + (9 + relief * 0.46) * light + glow * 79 + city * 2.5;
      rgba[offset + 1] = 10 + (45 + relief * 0.54) * light + glow * 156 + city * 1.43;
      rgba[offset + 2] = 23 + (86 + land * 21 + relief * 0.37) * light + glow * 217 + city * 0.63;
    }
    return true;
  };
}
