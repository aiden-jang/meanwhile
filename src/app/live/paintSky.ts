import { bearingLabel, horizontal, moonWaning, type SkyCity, type SkyLook } from "../../geo/tonight";
import { gmstDeg, type StarTable } from "../../geo/stars";
import type { SkyReading } from "./evening";
import { SkyLayers } from "./skyLayers";
type Pen = CanvasRenderingContext2D;
function seed(n: number) {
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
function orb(c: Pen, x: number, y: number, r: number, color: string, shade: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, shade || "rgba(0,0,0,0)");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function dot(c: Pen, x: number, y: number, r: number, col: string) {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function lunarSurface(c: Pen) {
  const rng = seed(2091);
  const g = c.createRadialGradient(0.24, -0.33, 0.1, 0.04, -0.1, 1.17);
  g.addColorStop(0, "#fffdf2");
  g.addColorStop(0.76, "#f6e6c7");
  g.addColorStop(1, "#c6bcae");
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  for (const [a, b, r] of [
    [-0.19, -0.45, 0.31],
    [-0.53, -0.05, 0.34],
    [-0.45, 0.2, 0.2],
    [0.33, -0.25, 0.23],
    [0.53, -0.05, 0.21],
    [0.71, -0.36, 0.13],
    [0.27, -0.52, 0.12],
  ]) {
    for (let j = 0; j < 55; j++)
      dot(
        c,
        a + (rng() - 0.5) * r * 1.3,
        b + (rng() - 0.5) * r * 1.3,
        r * (0.14 + rng() * 0.39),
        "#73685b0b",
      );
  }
  for (let j = 0; j < 4200; j++)
    dot(
      c,
      2 * rng() - 1,
      2 * rng() - 1,
      0.003 + 0.024 * rng() ** 5,
      rng() > 0.49 ? "#7165541a" : "#fff9ec75",
    );
}
function drawMoon(c: Pen, x: number, y: number, R: number, lit: number, flip: boolean, layers?: SkyLayers) {
  orb(c, x, y, R * 6, "#ecf5ff46", "#ccdfff00");
  orb(c, x, y, R * 2, "#fff8de78", "#fff2d600");
  c.save();
  c.translate(x, y);
  c.scale(R, R);
  dot(c, 0, 0, 1, "#15223a");
  c.clip();
  if (layers) layers.moon(c, lunarSurface);
  else lunarSurface(c);
  if (flip) c.scale(-1, 1);
  c.rotate(0.35);
  const q = lit / 50 - 1;
  c.beginPath();
  c.arc(0, 0, 1, Math.PI / 2, Math.PI * 1.5);
  for (let j = -100; j <= 100; j++) c.lineTo(-q * Math.sqrt(1 - (j / 100) ** 2), j / 100);
  c.fillStyle = "#22304aeb";
  c.fill();
  c.restore();
}
function horizon(c: Pen, w: number, y: number, phone: boolean, city: SkyCity) {
  const rng = seed(652 + Math.round(city.lon)),
    s = phone ? 0.55 : 1;
  c.save();
  c.translate(0, y);
  c.scale(s, s);
  const width = w / s;
  for (let j = 0; j < 3; j++) {
    c.fillStyle = ["#4a4153", "#242839", "#0d1728"][j];
    c.beginPath();
    c.moveTo(0, 100);
    let a = 0;
    for (let x = 0; x <= width + 3; x += 2) {
      a = 0.94 * a + (rng() - 0.5) * 3;
      c.lineTo(
        x,
        -12 +
          j * 12 +
          (12 * Math.sin(x / 64 + j) + 18 * Math.cos(x / 178 + j) + 6 * Math.sin(x / 25) + a) *
            (city.name === "New York" ? 0.5 : 1),
      );
    }
    c.lineTo(width, 100);
    c.fill();
  }
  c.fillStyle = "#091422";
  c.fillRect(0, 24, width, 240);
  function tower(x: number, h: number, b: number, layer: number, spire = false) {
    c.fillStyle = ["#434052", "#272c3c", "#0a1422"][layer];
    c.fillRect(x, 30 - h, b, h + 6);
    if (spire) {
      c.fillRect(x + b * 0.19, 18 - h, b * 0.62, 18);
      c.fillRect(x + b * 0.33, 11 - h, b * 0.34, 14);
      c.fillRect(x + b * 0.46, -8 - h, 1.5, 26);
      dot(c, x + b * 0.48, -8 - h, 1.1, "#fe9e78");
    }
    for (let k = 32 - h; k < 29; k += 4)
      for (let z = x + 1.7; z < x + b - 2; z += 3.6)
        if (rng() < 0.29) {
          c.fillStyle = ["#ffc684a8", "#fff0bc70", "#ffe7ae66", "#fa975744", "#c1e3fa72"][
            Math.floor(rng() * 5)
          ];
          c.fillRect(z, k, rng() * 1.6 + 0.65, 1.3);
        }
  }
  let spire = false;
  for (let layer = 0; layer < 3; layer++)
    for (let x = 0; x < width;) {
      const b = 5 + rng() * 16,
        h =
          (city.name === "Reykjavík" ? 12 : 32) *
          (Math.exp(-(((x - width * 0.74) / (0.18 * width)) ** 2)) * 1.9 + 0.6);
      tower(x, 10 + rng() ** 1.6 * h * (layer === 1 ? 1 : 0.52), b, layer);
      x += b + rng() * 2;
      if (!spire && layer === 1 && x > width * 0.73 && city.name === "New York") {
        tower(x, 108, 20, layer, true);
        spire = true;
        x += 20;
      }
    }
  c.fillStyle = "#0a1524";
  c.fillRect(0, 34, width, 140);
  for (let j = 0; j < 3400; j++) {
    const x = rng() * width,
      u = rng() ** 2;
    c.fillStyle = "rgba(255,185,114," + (1 - u) * rng() * 0.45 + ")";
    c.fillRect(x, 31 + u * 77, 1 + rng() * 3, 1);
  }
  c.restore();
}
// A scrollable planner can be taller than its viewport. Keep the chart above its date.
export function skyFrame(w: number, h: number, captionTop?: number) {
  const phone = w <= (captionTop === undefined ? 850 : 760);
  const base = phone ? Math.min(h * 0.415, (captionTop ?? Infinity) - 24) : h * 0.7;
  return { phone, base };
}

type SkyView = { city: SkyCity; when: number; reading: SkyReading; trail: SkyLook[] };
export function watchSky(node: HTMLCanvasElement, stars: StarTable, view: () => SkyView) {
  const layers = new SkyLayers();
  let frame: number | undefined;
  const draw = () => {
    if (frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      const { city, when, reading, trail } = view();
      paintSky(node, city, when, reading, stars, trail, { layers });
    });
  };
  const observer = new ResizeObserver(draw);
  observer.observe(node);
  return {
    draw,
    dispose() {
      observer.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
      layers.dispose();
    },
  };
}

export function paintSky(
  node: HTMLCanvasElement,
  city: SkyCity,
  when: number,
  { bodies, target, sun }: SkyReading,
  stars: StarTable,
  trail: SkyLook[],
  output?:
    | { width: number; height: number; ratio: number; captionTop?: never; layers?: never }
    | { captionTop?: number; layers?: SkyLayers; width?: never; height?: never; ratio?: never },
) {
  const auroraOn = target.kind === "aurora",
    meteorOn = target.kind === "meteor";
  const w = output?.width ?? node.clientWidth,
    h = output?.height ?? node.clientHeight,
    { phone, base } = skyFrame(w, h, output?.captionTop),
    ratio = output?.ratio ?? Math.min(1.65, window.devicePixelRatio, 2400 / Math.max(w, h));
  if (w <= 0 || h <= 0 || base <= 0) return;
  const width = Math.floor(w * ratio),
    height = Math.floor(h * ratio);
  if (width < 1 || height < 1) return;
  if (node.width !== width) node.width = width;
  if (node.height !== height) node.height = height;
  const c = node.getContext("2d");
  if (!c) return;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.lineWidth = 1;
  const focus = w * (phone ? 0.49 : 0.68),
    fov = phone ? 105 : 212,
    az = target.azimuth;
  const px = w / fov,
    py = (base - (phone ? 109 : 140)) / 90;
  const point = (b: SkyLook) => [focus + (((b.azimuth - az + 540) % 360) - 180) * px, base - b.altitude * py];
  const twilight = Math.max(0, Math.min(1, (sun + 18) / 18));
  const g = c.createLinearGradient(0, 0, 0, base + 32);
  ["#030812", "#09192f", "#132c4b", "#304764", "#745660", "#e69870"].forEach((v, i) =>
    g.addColorStop([0, 0.36, 0.68, 0.808, 0.92, 1][i], v),
  );
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  orb(c, focus, base + 120, base * 0.93, "#ffad795e", "#bc594100");
  if (twilight) {
    c.globalAlpha = twilight;
    orb(c, focus, base, w * 0.8, "#ffce7b", "#f07e4100");
    c.globalAlpha = 1;
  }
  if (auroraOn) {
    c.save();
    c.globalCompositeOperation = "screen";
    for (let j = 0; j < w; j += 1.3) {
      const t = j / w,
        y = base * (0.52 + 0.12 * Math.sin(t * 8) + 0.04 * Math.cos(t * 21) + 0.055 * Math.cos(t * 16)),
        l = base * (0.55 + 0.12 * Math.sin(j * 0.1) + 0.05 * Math.cos(j * 0.31));
      const g = c.createLinearGradient(j, y - l, j, y + 35);
      g.addColorStop(0, "#5d69ff00");
      g.addColorStop(0.45, "#418fc42b");
      g.addColorStop(0.87, "#49efb579");
      g.addColorStop(1, "#2cdb9e00");
      c.strokeStyle = g;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(j - 38, y - l);
      c.lineTo(j + 6, y + 38);
      c.stroke();
    }
    c.restore();
  }
  const sid = gmstDeg(when);
  for (let i = 0; i < stars.length; i += 3) {
    const b = horizontal(city, { lon: stars[i] - sid, lat: stars[i + 1] });
    if (b.altitude < 0) continue;
    const [x, y] = point(b);
    if (x < 0 || x > w) continue;
    const k = Math.max(0.05, (6.5 - stars[i + 2]) / 8);
    c.globalAlpha = (0.38 + 0.62 * k) * Math.min(1, b.altitude / 12) * (1 - twilight * 0.77);
    if (k > 0.48) orb(c, x, y, 11 * k, "#c5dfff9a", "#94c6ff00");
    dot(c, x, y, (0.56 + 1.54 * k * k) * (phone ? 0.8 : 1), "#ddeaff");
  }
  c.globalAlpha = 1;
  if (trail.length) {
    c.save();
    c.strokeStyle = "#f7dcba7d";
    c.lineWidth = 1.15;
    c.setLineDash([3, 6]);
    c.beginPath();
    let prev;
    for (const b of trail) {
      const [x, y] = point(b);
      if (b.altitude < 1 || !prev || Math.abs(prev - x) > w * 0.5) c.moveTo(x, y);
      else c.lineTo(x, y);
      prev = x;
    }
    c.stroke();
    c.restore();
  }
  if (meteorOn)
    for (const [u, v, l] of [
      [0.65, 0.42, 0.19],
      [0.34, 0.22, 0.1],
      [0.78, 0.57, 0.09],
    ]) {
      const x = w * u,
        y = base * v,
        vx = x - focus,
        vy = y - point(target)[1],
        r = (base * l) / Math.max(1, Math.hypot(vx, vy));
      const dx = vx * r,
        dy = vy * r;
      const g = c.createLinearGradient(x, y, x + dx, y + dy);
      g.addColorStop(0, "#ffffff00");
      g.addColorStop(1, "#fdfbdf");
      c.strokeStyle = g;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + dx, y + dy);
      c.stroke();
      dot(c, x + dx, y + dy, 1.7, "#fff4cd");
    }
  for (const b of bodies) {
    const [x, y] = point(b);
    if (x < 0 || x > w || b.altitude < 0) continue;
    if (b.name === "Moon")
      drawMoon(c, x, y, phone ? 24 : 39, b.lit ?? 0, moonWaning(when) !== city.lat < 0, output?.layers);
    else {
      orb(c, x, y, 24, "#fff4c9b0", "#ffa36000");
      dot(c, x, y, b.name === target.name ? 4 : 2.7, "#fff0c6");
    }
  }
  if (output?.layers)
    output.layers.horizon(c, city.name, w, base, ratio, (pen) => horizon(pen, w, base, phone, city));
  else horizon(c, w, base, phone, city);
  const fade = c.createLinearGradient(0, base + 5, 0, base + 105);
  fade.addColorStop(0, "#040b1500");
  fade.addColorStop(1, "#040b15");
  c.fillStyle = fade;
  c.fillRect(0, base + 5, w, h);
  if (!phone) {
    const scrim = c.createLinearGradient(0, 0, w * 0.64, 0);
    scrim.addColorStop(0, "#040b15f2");
    scrim.addColorStop(0.34, "#040b15cd");
    scrim.addColorStop(1, "#040b1500");
    c.fillStyle = scrim;
    c.fillRect(0, 0, w, h);
  }
  const [tx, ty] = point(target),
    R = target.name === "Moon" ? (phone ? 24 : 39) : 10;
  if (target.kind === "horizon" || auroraOn) return;
  const label = meteorOn ? "Radiant" : target.name;
  const labelX = tx + R + 47;
  const labelWidth = Math.max(36, w - labelX - 7);
  c.save();
  c.strokeStyle = "#ffdeb6ae";
  c.beginPath();
  c.moveTo(tx + R + 7, ty);
  c.lineTo(tx + R + 23, ty);
  c.lineTo(tx + R + 41, ty - 18);
  c.stroke();
  c.fillStyle = "#fff2dd";
  c.font = "500 " + (phone ? 13 : 18) + 'px "Geist Variable", sans-serif';
  c.textAlign = "left";
  c.shadowColor = "#000";
  c.shadowBlur = 5;
  c.fillText(label, labelX, ty - 14, labelWidth);
  if (meteorOn) {
    c.beginPath();
    c.arc(tx, ty, 10, 0, 2 * Math.PI);
    c.stroke();
  }
  c.font = "500 " + (phone ? 11 : 13) + 'px "Geist Mono Variable", monospace';
  c.fillStyle = "#e0e7ef";
  c.fillText(
    bearingLabel(az) + "  " + (Math.round(az) % 360) + "°",
    labelX,
    ty + (phone ? 2 : 6),
    labelWidth,
  );
  c.restore();
}
