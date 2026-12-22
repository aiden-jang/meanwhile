import { byName, readPair, weekInfo } from "../src/app/live/paths/links";
import { sunElevation } from "../src/geo/sun";
import { canvas } from "./previewPng";
import typeData from "./cardType.json";

type Paper = ReturnType<typeof canvas>;
const glyphs: Record<string, (string | number)[]> = typeData;
// Only public city names and the fixed card alphabet have masks.
async function typeset(paper: Paper, lines: [string, number, number][]) {
  const runs = lines.map(([label, x, y]) => ({
    x,
    y,
    keys: Object.hasOwn(glyphs, label) ? [label] : Array.from(label),
  }));
  const masks = new Map<string, Uint8Array>();
  await Promise.all(
    [...new Set(runs.flatMap((r) => r.keys))].map(async (k) => {
      if (k === " ") return;
      const data = Uint8Array.from(atob(String(glyphs[k][2])), (c) => c.charCodeAt(0));
      const stream = new Response(data).body!.pipeThrough(new DecompressionStream("deflate"));
      masks.set(k, new Uint8Array(await new Response(stream).arrayBuffer()));
    }),
  );
  for (const { x, y, keys } of runs) {
    let left = x;
    for (const key of keys) {
      if (key === " ") {
        left += 16;
        continue;
      }
      const mask = masks.get(key)!,
        w = Number(glyphs[key][0]),
        h = Number(glyphs[key][1]);
      const top = y + (keys.length > 1 ? Math.round((34 - h) / 2) : 0);
      for (let j = 0; j < h; j++) {
        const start = (top + j) * paper.stride + left + 1;
        for (let i = 0; i < w; i++) {
          const alpha = mask[j * w + i];
          if (alpha > 10) paper.pixels[start + i] = 224 + (alpha >> 3);
        }
      }
      left += w + 4;
    }
  }
}
function skyline(p: Paper, offset: number, width: number, light: number, seed: number, name: string) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const day = Math.max(0, Math.min(1, (light + 7) / 23));
  const base = offset ? 100 : 0;
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) ** 1.65;
    p.color(base + i, 5 + a * (65 + 130 * day), 13 + a * (72 + 144 * day), 32 + a * (89 + 116 * day));
  }
  for (let i = 0; i < 3; i++)
    p.color(
      base + 90 + i,
      7 + (2 - i) * (10 + 22 * day),
      16 + (2 - i) * (13 + 23 * day),
      31 + (2 - i) * (16 + 23 * day),
    );
  for (let y = 0; y < 630; y++)
    p.line(
      offset,
      y,
      width,
      base + (y < 439 ? Math.floor(y / 5) : Math.max(0, 46 - Math.floor((y - 439) / 4))),
    );
  if (day < 0.6)
    for (let i = 0; i < 175; i++)
      p.line(
        offset + Math.floor(random() * (width - 2)),
        Math.floor(random() * 390),
        i % 9 === 0 ? 2 : 1,
        base + 60 + Math.floor(random() * 29),
      );
  if (name === "week") {
    for (let x = 471; x < width; x += 3) {
      const y = 130 + Math.round(Math.sin(x * 0.013) * 34 + Math.sin(x * 0.004) * 64);
      const glow = 20 * ((x - 471) / (width - 471));
      for (let j = 0; j < 112; j++) {
        const strength = Math.floor(glow * Math.sin((Math.PI * j) / 112) ** 2);
        if (strength) p.line(x, y + j, 3, 200 + strength);
      }
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    let x = 0;
    while (x < width) {
      const w = Math.min(width - x, 7 + Math.floor(random() * 23));
      const bottom = 435 + layer * 12;
      const top = bottom - 16 - Math.floor(random() * (139 - layer * 28));
      for (let y = top; y < bottom; y++) {
        p.line(offset + x, y, w, base + 90 + layer);
        if ((y - top) % 7 === 3)
          for (let k = 3; k < w - 2; k += 5)
            if (random() > 0.58 + day * 0.4) p.line(offset + x + k, y, 2, 223);
      }
      x += w;
    }
  }
  const tower = offset + Math.round(width * 0.69);
  if (name === "Seoul" || name === "Tokyo" || name === "New York") {
    const block = name === "New York";
    for (let y = 178; y < 425; y++) {
      const r = y < 222 ? 1 : block ? Math.min(20, 5 + Math.floor((y - 222) / 16)) : y < 240 ? 12 : 3;
      p.line(tower - r, y, 2 * r, base + 91);
    }
    p.line(tower - 1, 177, 3, 223);
  }
  for (let i = 0; i < 900; i++)
    p.line(
      offset + Math.floor(random() * (width - 17)),
      463 + Math.floor(random() ** 2 * 88),
      1 + Math.floor(random() * 16),
      base + 10 + Math.floor(random() * 40),
    );
}
const date = (t: number) => new Date(t).toISOString().slice(0, 10);
export async function previewArt(path: string) {
  const pair = readPair(path),
    week = weekInfo(path);
  if (!pair && !week) return null;
  const p = canvas();
  for (let n = 0; n < 32; n++) p.color(224 + n, 14 + n * 7.7, 27 + n * 7.1, 45 + n * 6.2);
  p.color(223, 255, 206, 139);
  const lines: [string, number, number][] = [["meanwhile.", 43, 39]];
  if (pair) {
    for (const [i, name] of [pair.first, pair.second].entries()) {
      const city = byName(name);
      const clock = new Date(pair.at)
        .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: city.zone })
        .replace(/\s/g, " ");
      skyline(p, i * 600, 600, sunElevation(city.lon, city.lat, pair.at), Math.floor(city.lon * 1000), name);
      lines.push([name, 43 + i * 600, 133], [clock, 43 + i * 600, 222]);
    }
    lines.push([date(pair.at) + "  " + new Date(pair.at).toISOString().slice(11, 16) + " UTC", 665, 558]);
  } else if (week) {
    for (let n = 0; n < 23; n++) p.color(200 + n, 9 + n * 2, 24 + n * 7, 48 + n * 6);
    skyline(p, 0, 1200, -20, week.end / 86400000, "week");
    lines.push(
      ["Earth this week.", 43, 159],
      [date(week.end - 7 * 86400000) + " / " + date(week.end - 86400000), 43, 294],
      ["STOP", 43, 548],
      [String(week.stop + 1) + " / 3", 185, 548],
    );
  }
  await typeset(p, lines);
  return p.png();
}
