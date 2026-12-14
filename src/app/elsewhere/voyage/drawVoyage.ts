import { filmCanvas, type FilmCanvas } from "../../film/filmCanvas";
import { atlanticCities, center, clocks, equinox, radius, route } from "./projection";

type Point = [number, number];

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, paint: string) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r);
  halo.addColorStop(0, paint);
  halo.addColorStop(1, paint.slice(0, 7) + "00");
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = halo;
  ctx.fill();
}

function label(
  { ctx, phone, color, circle, line }: FilmCanvas,
  [x, y]: Point,
  name: string,
  sign: number,
  slope: number,
  time?: string,
) {
  const scale = phone ? 1.45 : 1;
  const a = x + sign * 36 * scale,
    b = y + slope * 61 * scale;
  ctx.save();
  ctx.shadowColor = "#000d";
  ctx.shadowBlur = 11;
  glow(ctx, x, y, 32 * scale, color + "bb");
  circle(x, y, 10 * scale, "#ffffff99", 1.5 * scale);
  circle(x, y, 5 * scale, "#fff");
  line(
    "#f6f9ffcc",
    1.4 * scale,
    [x + 4 * scale * sign, y + 6 * scale * slope],
    [a, b],
    [a + 15 * scale * sign, b],
  );
  const tx = a + 24 * scale * sign;
  const textWidth = Math.max(name.length * 11.5, 67) * scale;
  ctx.save();
  ctx.translate(tx + sign * textWidth * 0.5, b + (time ? 11 * scale : 0));
  ctx.scale(1.56, 1);
  glow(ctx, 0, 0, 56 * scale, "#020814ed");
  ctx.restore();
  ctx.shadowColor = "#01030d";
  ctx.shadowBlur = 8;
  ctx.strokeStyle = "#04101c88";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3 * scale;
  ctx.textAlign = sign > 0 ? "left" : "right";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.font = "520 " + (phone ? 27 : 21) + 'px "Geist Variable", sans-serif';
  ctx.strokeText(name, tx, b);
  ctx.fillText(name, tx, b);
  if (time) {
    ctx.font = "500 " + (phone ? 25 : 18) + 'px "Geist Mono Variable", monospace';
    ctx.fillStyle = "#ffd6a4";
    ctx.strokeText(time, tx, b + 26 * scale);
    ctx.fillText(time, tx, b + 26 * scale);
  }
  ctx.restore();
}

const bands = [
  [46, "#ff69130a"],
  [24, "#ffa35a15"],
  [10, "#ffaf7236"],
  [3, "#ffcf92b5"],
  [1.5, "#ffffdfbb"],
] as const;

function sunlight(canvas: FilmCanvas, p: number, day: HTMLImageElement) {
  const { ctx, circle } = canvas;
  const { tilt, boundary, illumination } = equinox(p);
  const path = new Path2D();
  for (let i = 0; i <= 180; i++) path.lineTo(...boundary(i / 180));
  const lit = new Path2D(path);
  lit.arc(center, center, radius, tilt + Math.PI / 2, tilt - Math.PI / 2, true);
  lit.closePath();
  ctx.save();
  ctx.clip(lit);
  ctx.drawImage(day, 0, 0, 1200, 1200);
  ctx.restore();
  ctx.save();
  ctx.translate(center, center);
  ctx.rotate(tilt);
  const band = ctx.createRadialGradient(0, 0, 460, 0, 0, 580);
  band.addColorStop(0, "#6aa0ff00");
  band.addColorStop(0.63, "#73bdff11");
  band.addColorStop(0.7, "#b1ecff77");
  band.addColorStop(0.74, "#8dd7ff38");
  band.addColorStop(1, "#218eff00");
  ctx.globalAlpha = 0.25 + 0.75 * illumination;
  ctx.beginPath();
  ctx.arc(0, 0, 580, -Math.PI / 2, Math.PI / 2);
  ctx.fillStyle = band;
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.lineCap = "round";
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = 0.36 + 0.64 * illumination;
  for (const [size, colour] of bands) {
    ctx.lineWidth = size;
    ctx.strokeStyle = colour;
    ctx.stroke(path);
  }
  const [x, y] = boundary(0.5);
  glow(ctx, x, y, 93, "#ff934454");
  circle(x, y, 5, "#fff6d7");
  ctx.restore();
  const { newYork, london } = clocks(p);
  label(canvas, atlanticCities.newYork, "New York", -1, 1, newYork);
  label(canvas, atlanticCities.london, "London", 1, -1, london);
}

function passage(canvas: FilmCanvas, p: number) {
  const { ctx, phone, color, trace, line, circle } = canvas;
  const scale = phone ? 1.45 : 1;
  ctx.save();
  ctx.lineCap = "round";
  ctx.setLineDash([5 * scale, 9 * scale]);
  trace((t) => route(t, false), "#cdefff4a", 1.4 * scale);
  ctx.setLineDash([]);
  trace(route, "#ecffff84", 1.8 * scale);
  ctx.shadowBlur = 18;
  ctx.shadowColor = "#49f9ff";
  trace(route, color, 3.2 * scale, p);
  ctx.restore();
  const [x, y] = route(p),
    [sx, sy] = route(p, false),
    [ax, ay] = route(p - 0.001),
    [bx, by] = route(p + 0.001);
  if (p > 0.04 && p < 0.96) {
    line("#bafaff66", 1.4 * scale, [x, y], [sx, sy]);
    circle(sx, sy, 4 * scale, color);
  }
  label(canvas, route(0), "New York", -1, 1);
  label(canvas, route(1), "Tokyo", 1, 1);
  glow(ctx, x, y, 67 * scale, "#6aefff80");
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(by - ay, bx - ax));
  ctx.scale(scale, scale);
  ctx.fillStyle = "#f6ffff";
  ctx.shadowColor = "#051e28";
  ctx.shadowBlur = 6;
  ctx.fill(
    new Path2D(
      "M22 0Q21 -3 15 -3H5L-7 -20H-11L-5 -3H-15L-20 -9H-22L-20 0L-22 9H-20L-15 3H-5L-11 20H-7L5 3H15Q21 3 22 0Z",
    ),
  );
  ctx.restore();
}

export function drawVoyage(
  ctx: CanvasRenderingContext2D,
  phone: boolean,
  p: number,
  day: HTMLImageElement | null,
) {
  const canvas = filmCanvas(ctx, phone, day ? "#ffce90" : "#abf7f0");
  ctx.clearRect(0, 0, 1200, 1200);
  ctx.save();
  if (day) sunlight(canvas, p, day);
  else passage(canvas, p);
  ctx.restore();
}
