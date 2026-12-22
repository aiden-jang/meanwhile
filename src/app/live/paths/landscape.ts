import { skyBodies, type SkyCity } from "../../../geo/tonight";
import { sunElevation, solarHour } from "../../../geo/sun";
import { cityLight } from "../../elsewhere/city/cityLight";
export function lightHour(city: SkyCity, time: number) {
  const elev = sunElevation(city.lon, city.lat, time);
  const phase = elev > 0 ? Math.min(5.7, elev / 6) : Math.max(-5.5, elev * 0.2);
  return solarHour(city.lon, time) < 12 ? 6.3 + phase : 18 - phase;
}
export function landscape(node: HTMLCanvasElement, city: SkyCity, time: number, hour: number) {
  const palette = cityLight("ny", hour),
    p = palette as Record<string, string>,
    night = Number(palette.dark),
    seoul = city.name === "Seoul";
  const c = node.getContext("2d");
  if (!c) return;
  node.width = node.height = 1050;
  c.scale(1050 / 800, 1050 / 800);
  let seed = 12345 + Math.floor(city.lon * 100);
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const rect = (x: number, y: number, w: number, h: number, color: string | CanvasGradient) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const line = (x: number, y: number, u: number, v: number, color: string, w = 1) => {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = w;
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  };
  const dot = (x: number, y: number, r: number, col: string) => {
    c.beginPath();
    c.fillStyle = col;
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  const halo = (x: number, y: number, r: number, v: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, v);
    g.addColorStop(1, v.slice(0, 7) + "00");
    rect(x - r, y - r, 2 * r, 2 * r, g);
  };
  const grad = (y: number, y2: number, colors: string[]) => {
    const g = c.createLinearGradient(0, y, 0, y2);
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
    return g;
  };
  rect(0, 0, 800, 568, grad(0, 535, [p.top, p.high, p.low, p.horizon]));
  c.globalAlpha = Number(palette.stars);
  for (let i = 0; i < 250; i++) dot(rand() * 800, rand() * 430, 0.25 + rand() ** 5 * 1.1, "#fffbec");
  c.globalAlpha = 1;
  const sun = sunElevation(city.lon, city.lat, time),
    moon = skyBodies(city, time)[0];
  const x = 543 - 245 * Math.min(1, Math.max(0, (hour - 6) / 12)),
    y = 420 - Math.max(0, sun) * 4.2;
  if (sun > -4) {
    c.globalAlpha = Math.min(1, (sun + 4) * 0.25);
    halo(x, y, 212, "#ffcf7caa");
    halo(x, y, 92, "#fff1bdc8");
    dot(x, y, 25, "#fff3d1");
    c.globalAlpha = 1;
  }
  if (moon.altitude > 0 && night > 0.45) {
    const my = 396 - 2.8 * moon.altitude;
    halo(535, my, 85, "#c0e4ff70");
    dot(535, my, 14, "#fbf4dc");
    if (moon.lit! < 75) dot(535 + moon.lit! * 0.22, my - 3, 14, p.high);
  }
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(0, 570);
    for (let X = 0; X <= 801; X += 2) {
      const mountain = seoul ? 120 * Math.exp(-(((X - 291) / 131) ** 2)) : 0;
      c.lineTo(
        X,
        410 +
          i * 39 +
          Math.sin(X / 51 + i * 2) * 12 +
          Math.cos(X / 14) * 4 -
          rand() * 4 -
          (i == 1 ? mountain : 18 * Math.sin(X / 79 + i)),
      );
    }
    c.lineTo(800, 570);
    c.fillStyle = [p.far, p.wall, p.base][i];
    c.fill();
  }
  if (seoul) {
    const x = 295;
    line(x, 341, x, 254, p.base, 9);
    line(x, 339, x, 260, "#e5d7d0", 3);
    for (let i = 0; i < 9; i++) {
      const w = i < 3 ? 21 : i < 7 ? 29 : 23;
      rect(x - w / 2, 238 + i * 3, w, 3, i % 2 ? p.base : i === 4 ? "#ffe0ab" : "#8d9db9");
    }
    line(x, 238, x, 186, "#acb9d5", 3);
    line(x, 187, x, 159, "#d0917d", 1.8);
    for (let i = 0; i < 4; i++) {
      rect(x - 3, 191 + i * 12, 6, 6, "#d6644a");
      dot(x, 161 + i * 21, 1.6, "#ff9373");
    }
    halo(x, 253, 43, "#8dd4ff66");
    halo(x, 160, 10, "#ff624e88");
  }
  for (let i = 0; i < 3; i++)
    for (let x = -4; x < 810;) {
      const w = 5 + rand() * (13 + 6 * i),
        h = 13 + rand() * (seoul ? 68 : 120) * (1 + Math.sin(x / 110) * 0.35) + 10 * i,
        bt = 525 + i * 14;
      rect(x, bt - h, w, h, [p.glass, p.wall, p.base][i]);
      rect(x, bt - h, 2, h, p.glass);
      for (let row = bt - h + 3; row < bt - 4; row += 5)
        for (let j = x + 3; j < x + w - 2; j += 4) {
          if (rand() > 0.63) {
            c.globalAlpha = 0.15 + rand() * night * 0.8;
            rect(j, row, 2, 2, rand() > 0.55 ? "#ffd494" : "#a3caff");
          }
        }
      c.globalAlpha = 1;
      x += w + rand() * 4;
    }
  rect(0, 554, 800, 246, grad(554, 800, [p.water, p.deep, "#071625"]));
  for (let j = 0; j < 95; j++) {
    const x = rand() * 800,
      col = rand() < 0.6 ? "#ffca87" : "#c7dfff";
    c.globalAlpha = 0.3 + night * 0.6;
    dot(x, 551, 1.6, col);
    halo(x, 551, 7, col + "68");
    for (let i = 0; i < 22; i++) {
      c.globalAlpha = rand() * 0.4;
      rect(x - 4 + rand() * 8, 556 + rand() ** 2 * 88, 1 + rand() * 11, 1, col);
    }
  }
  for (let i = 0; i < 1600; i++) {
    c.globalAlpha = 0.06 + rand() * 0.2;
    rect(rand() * 800, 560 + rand() * 240, rand() * 39, 1, i % 2 ? p.base : p.low);
  }
  c.globalAlpha = 1;
  if (seoul) {
    for (let x = -6; x < 810; x += 110) {
      rect(x, 548, 10, 37, p.base);
      line(x, 549, x + 55, 529, "#dd9e71", 2);
      line(x + 55, 529, x + 110, 549, "#dd9e71", 2);
      for (let n = 1; n < 11; n++)
        line(x + n * 10, 551, x + n * 10, 529 + Math.abs(55 - n * 10) * 0.36, p.rim, 2);
      for (let i = 0; i < 10; i++) {
        line(x - 5, 589 + i * 2, x + rand() * 23, 589 + i * 2, "#06183142", 2);
        line(x + 30, 580 + i * 3, x + 30 + rand() * 40, 580 + i * 3, "#ffca853b", 1);
      }
    }
    rect(0, 547, 800, 8, p.base);
    rect(0, 546, 800, 2, "#fed99f");
    for (let x = 0; x < 800; x += 20) {
      dot(x, 546, 2, "#ffedcb");
      halo(x, 546, 16, "#ffbe6f82");
    }
  }
}
