import { turn, type FilmCanvas } from "./filmCanvas";

export function aurora(view: FilmCanvas, p: number) {
  const { ctx, phone, scale, random, line, glow, mark } = view;
  const size = phone ? 330 : 585;
  const x = phone ? 189 : 987;
  const y = phone ? 258 : 392;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 220; i++) {
    const t = i / 220;
    const u = x + (t - 0.5) * size * 1.4;
    const v = y + (0.5 - t) * size * 0.75 + Math.sin(t * 13 + p * turn) * size * 0.039;
    const height = (0.4 + random() * 0.95) * size * (0.12 + 0.16 * Math.sin(Math.PI * t) ** 2);
    const ray = ctx.createLinearGradient(u, v - height, u, v);
    ray.addColorStop(0, "#29f8ce00");
    ray.addColorStop(0.86, "#4bfbae13");
    ray.addColorStop(1, "#b4f8be31");
    line(ray, 3.2 * scale, [u - height * 0.09, v - height], [u, v]);
  }
  ctx.restore();
  glow(x + (0.5 - p) * size, y + (p - 0.5) * size * 0.4, size * 0.38, "#1affb6", 0.2);
  mark(x + size * 0.1, y + size * 0.29, "Tromsø", 24, 44);
}

export function meteors(view: FilmCanvas, p: number) {
  const { ctx, phone, scale, random, line, glow, circle, mark } = view;
  const x = phone ? 218 : 1022;
  const y = phone ? 197 : 267;
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const angle = random() * turn;
    const age = (p * ((i % 3) + 1) + random()) % 1;
    const length = (28 + 80 * random()) * scale;
    const distance = (65 + 465 * age) * scale;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const headX = x + distance * dx;
    const headY = y + distance * dy;
    const endX = headX - length * dx;
    const endY = headY - length * dy;
    const trail = ctx.createLinearGradient(headX, headY, endX, endY);
    trail.addColorStop(0, "#fffffe");
    trail.addColorStop(1, "#90c5ff00");
    ctx.globalAlpha = Math.sin(age * Math.PI) ** 2;
    line(trail, (2.4 - 1.6 * random()) * scale, [headX, headY], [endX, endY]);
    glow(headX, headY, 6 * scale, "#adceff", 0.55);
  }
  ctx.restore();
  circle(x, y, 23 * scale, "#b8d8fc9c", 1);
  mark(x, y, "Radiant", -35, -39);
}

export function orbit(view: FilmCanvas, p: number) {
  const { ctx, phone, color, scale, trace, project, glow, mark } = view;
  const position = (t: number) => project(120 + 990 * t, 872 - 448 * t - 199 * Math.sin(t * Math.PI));
  const elapsed = phone ? 0.12 + 0.76 * p : p;
  ctx.setLineDash([5, 7]);
  trace(position, "#ffffff73", 1.6 * scale);
  ctx.setLineDash([]);
  trace(position, color, 2 * scale, elapsed);
  const [x, y] = position(elapsed);
  mark(...project(727, 534), "New York", -34, 52, "#ffbd86");
  glow(x, y, 36 * scale, color);
  mark(x, y, "ISS", p > 0.65 ? -38 : 38, -46);
}

export function eclipse(view: FilmCanvas, p: number) {
  const { ctx, phone, scale, color, circle, glow, disk } = view;
  const x = phone ? 201 : 1006;
  const y = phone ? 281 : 430;
  const radius = phone ? 120 : 218;
  const distance = Math.abs(p - 0.5);
  glow(x + radius * 0.72, y - radius * 0.76, radius * 0.94, "#ffb664", (1 - 2 * distance) * 0.46);
  if (distance > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, distance * 5);
    const solar = ctx.createRadialGradient(x, y, 0, x, y, radius);
    solar.addColorStop(0, "#fffdf5");
    solar.addColorStop(1, "#ffcf86");
    glow(x, y, radius * 1.45, "#ffd583", 0.44);
    circle(x, y, radius, solar);
    disk(x, y, radius + 0.5);
    ctx.clip();
    circle(x + (p - 0.5) * radius * 3.96, y + (p - 0.5) * radius * 0.38, radius + 1, "#0a0913");
    ctx.restore();
  }
  const dialY = phone ? 432 : 742;
  const size = phone ? 10 : 18;
  for (let i = 0; i < 5; i++) {
    const dialX = (phone ? 195 : 1001) + (i - 2) * (phone ? 32 : 60);
    circle(dialX, dialY, size, "#ffe8bb");
    ctx.save();
    ctx.clip();
    circle(dialX + (i - 2) * size * 0.9, dialY, size, "#10131a");
    ctx.restore();
    circle(dialX, dialY, size, "#fff6", 0.75);
    if (i === Math.round(4 * p)) circle(dialX, dialY, size + 6 * scale, color, 1.8 * scale);
  }
}

export function solarLoops(view: FilmCanvas, p: number) {
  const { phone, scale, glow, circle, mark, trace } = view;
  const x = phone ? 199 : 1078;
  const y = phone ? 242 : 411;
  for (let j = 0; j < 6; j++) {
    const level = j / 6;
    trace(
      (t) => [
        x + ((t - 0.6) * (94 + 111 * level) + Math.sin(t * Math.PI) * level * 39) * scale,
        y + ((Math.cos(Math.PI * t) - 0.5) * 24 - Math.sin(Math.PI * t) * (16 + 43 * p + 45 * level)) * scale,
      ],
      "#ffedab44",
      1.45 * scale,
    );
  }
  glow(x - 16 * scale, y - 8 * scale, 88 * scale, "#ff8c34", 0.22 + p * 0.32);
  circle(x - 42 * scale, y, 45 * scale, "#ffeeb688", 1.2 * scale);
  mark(x - 42 * scale, y, "Active region", -45, 97);
}

export function cityLights(view: FilmCanvas, p: number) {
  const { ctx, phone, scale, height, line, circle } = view;
  const left = phone ? 0 : 570;
  const x = phone ? 38 + p * 314 : 645 + p * 675;
  const y = phone ? 262 : 405;
  const extent = phone ? 137 : 254;
  const night = ctx.createLinearGradient(left, 0, x + 1, 0);
  night.addColorStop(0, "#02081400");
  night.addColorStop(1, "#001024ce");
  ctx.fillStyle = night;
  ctx.fillRect(left, 0, x - left, height);
  line("#fff9", 1.3, [x, y - extent], [x, y + extent]);
  circle(x, y, 19 * scale, "#091625bc");
  circle(x, y, 19 * scale, "#fff", 1.25 * scale);
  for (const sign of [-1, 1]) {
    const dx = sign * scale;
    line("#fff", 2 * scale, [x + 4 * dx, y - 5 * scale], [x + 9 * dx, y], [x + 4 * dx, y + 5 * scale]);
  }
}

export function transit(view: FilmCanvas, p: number) {
  const { centerX, centerY, scale, mark, circle } = view;
  const step = p * p * (3 - 2 * p);
  const x = centerX + 104 * scale * (1 - step);
  const y = centerY - 62 * scale + 100 * scale * step;
  mark(x, y, "New York", -38, -52);
  circle(x, y, 47 * scale, "#baddff6b", 1);
  circle(x, y, 32 * scale, "#baddff4c", 1);
}
