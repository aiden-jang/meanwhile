import { turn, type FilmCanvas } from "./filmCanvas";

export function hurricane(view: FilmCanvas, p: number) {
  const { ctx, phone, scale, color, trace, mark, circle } = view;
  const x = phone ? 194 : 998;
  const y = phone ? 270 : 403;
  const track = (t: number): [number, number] => [
    x + ((t - p) * -296 + 480 * ((t - 0.55) ** 2 - (p - 0.55) ** 2)) * scale,
    y + ((p - t) * 476 - 54 * (Math.sin(t * turn) - Math.sin(p * turn))) * scale,
  ];
  ctx.setLineDash([6, 7]);
  trace(track, "#f1eee7a6", 1.7 * scale);
  ctx.setLineDash([]);
  trace(track, color, 3 * scale, p, 50);
  for (let i = 0; i < 9; i++) circle(...track(i / 8), 3 * scale, "#fff");
  for (const r of [43, 79, 114]) circle(x, y, r * scale, "#b4f7ff70", 1.4 * scale);
  mark(x, y, "Eye", 39, -34);
}

export function wavefronts(view: FilmCanvas, p: number) {
  const { scale, project, onGlobe, globeSize, mark, circle } = view;
  const [x, y] = project(529, 518);
  onGlobe(() => {
    for (const [speed, tint] of [
      [1, "#ffbc98"],
      [0.59, "#8dd8ff"],
    ] as const) {
      const radius = Math.max(1, globeSize * 0.515 * speed * p);
      circle(x, y, radius, tint + "18");
      circle(x, y, radius, tint, 2.6 * scale);
      circle(x, y, Math.max(0, radius - 6 * scale), tint + "77", 1.2 * scale);
    }
  });
  mark(x, y, "Epicenter", 27, -43);
}

export function lava(view: FilmCanvas, p: number) {
  const { phone, glow, color, scale, trace, mark } = view;
  const x = phone ? 193 : 985;
  const y = phone ? 302 : 453;
  glow(x, y, 192 * scale, "#ff5813", 0.18 + 0.29 * Math.sin(p * Math.PI));
  const profile = (t: number): [number, number] => [
    x + (t - 0.5) * 487 * scale,
    y + (182 + Math.sin(t * 4.1 - 1) * 20 + Math.sin(16 * t) * 10 + 53 * t + 6 * Math.sin(t * 55)) * scale,
  ];
  trace(profile, "#fff7", 1.3 * scale);
  trace(profile, color, 2.8 * scale, p, 55);
  mark(...profile(p), "Flow", p > 0.56 ? -25 : 25, -53);
}

export function lightning(view: FilmCanvas, p: number) {
  const { phone, scale, color, trace, glow, circle } = view;
  const x = phone ? 196 : 966;
  const y = phone ? 260 : 365;
  glow(x, y, 311 * scale, "#b788ff", 0.12 + 0.39 * Math.sin(p * Math.PI) ** 2);
  const pulse = (t: number): [number, number] => {
    const intensity =
      4 + 40 * Math.exp(-((t - 0.39) ** 2) / 0.015) + 15 * Math.exp(-((t - 0.69) ** 2) / 0.024);
    const ripple = 0.45 * Math.cos(153 * t) + 0.6 * Math.sin(259 * t);
    return [x + (t - 0.5) * 565 * scale, y + (230 + intensity * ripple) * scale];
  };
  trace(pulse, "#ffffff89", 1.4 * scale, 1, 320);
  trace(pulse, color, 2 * scale, p, 250);
  circle(...pulse(p), 4 * scale, "#fff");
}

export function wildfire(view: FilmCanvas, p: number) {
  const { phone, scale, trace, mark } = view;
  const x = phone ? 184 : 994;
  const y = phone ? 276 : 409;
  const contours = ["#ffe0be", "#ffbd8792", "#ffbd8768", "#ffbd8741"];
  contours.forEach((tint, i) => {
    const front = (t: number): [number, number] => [
      x + (t - 0.5) * 568 * scale,
      y +
        ((0.5 - t) * 340 + i * 33 + 44 - 69 * p + 13 * Math.sin(19 * t + i * 0.42) + 6 * Math.sin(45 * t)) *
          scale,
    ];
    trace(front, tint, (i === 0 ? 2 : 1.5) * scale);
    if (i === 0) mark(...front(0.57), "Fire line", -42, -64);
  });
}

export function currents(view: FilmCanvas, p: number, vapor: boolean) {
  const { ctx, scale, color, random, project, onGlobe, mark } = view;
  const east = vapor ? (t: number) => 79 + 1095 * t : (t: number) => 423 + 560 * t + 25 * Math.sin(t * 7.3);
  const south = vapor
    ? (t: number, offset: number) =>
        560 +
        Math.cos(t * 6.6 + p * 2) * 80 -
        263 * t +
        offset * (1 + 0.47 * Math.sin(9 * t)) +
        15 * Math.sin(t * 16 + offset / 33)
    : (t: number, offset: number) =>
        626 -
        362 * t -
        64 * Math.sin(5 * t) +
        offset * (1 + 0.46 * Math.cos(5 * t)) +
        9 * Math.sin(13 * t + offset / 30);

  // Draw in atlas space to avoid allocating thousands of projected points per frame.
  onGlobe(() => {
    const pixel = view.globeSize / 1200;
    ctx.translate(...project(0, 0));
    ctx.scale(pixel, pixel);
    const lines = vapor ? 148 : 94;
    for (let i = 0; i < lines; i++) {
      const offset = (random() - 0.5) * (vapor ? 146 : 214);
      const phase = (random() + p * (1 + (i % 2))) % 1;
      ctx.beginPath();
      for (let j = 0; j <= 48; j++) {
        const t = j / 48;
        ctx.lineTo(east(t), south(t, offset));
      }
      ctx.strokeStyle = color + (vapor ? "0f" : "13");
      ctx.lineWidth = ((vapor ? 6 : 1) * scale) / pixel;
      ctx.stroke();

      ctx.beginPath();
      for (let j = 0; j <= 8; j++) {
        const t = phase + j * 0.011;
        ctx.lineTo(east(t), south(t, offset));
      }
      ctx.strokeStyle = i % 3 ? color + "8c" : "#ffffffad";
      ctx.lineWidth = ((0.7 + random() * 1.5) * scale) / pixel;
      ctx.stroke();
    }
  });
  // The vapor field extends beyond the right limb so streamlines exit cleanly. Keep its pin on Earth.
  const t = vapor ? 0.08 + 0.8 * p : p;
  mark(...project(east(t), south(t, 0)), vapor ? "Vapor" : "Buoy", p > 0.5 ? -23 : 23, -56);
}

export function stars(view: FilmCanvas, p: number) {
  const { width, height, random, glow } = view;
  for (let i = 0; i < 40; i++) {
    glow(
      width * random(),
      height * random(),
      random() * 3 + 0.4,
      "#abcfff",
      0.19 + 0.18 * Math.sin(turn * p + i),
    );
  }
}
