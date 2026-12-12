type Paint = string | CanvasGradient;
type Point = [number, number];
type Curve = (t: number) => Point;

export const turn = 2 * Math.PI;

export function filmCanvas(ctx: CanvasRenderingContext2D, phone: boolean, color: string) {
  const scale = phone ? 0.55 : 1;
  const width = phone ? 390 : 1440;
  const height = phone ? 844 : 900;
  const centerX = phone ? 195 : 986.4;
  const centerY = phone ? 271.9 : 464.4;
  const globeSize = phone ? 475.8 : 964.8;
  const pixel = globeSize / 1200;

  // Reset the particle seed every frame so seeking to a point always restores the same paths.
  let seed = 225;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function stroke(paint: Paint, weight: number) {
    ctx.strokeStyle = paint;
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  function line(paint: Paint, weight: number, ...points: Point[]) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    stroke(paint, weight);
  }

  function trace(point: Curve, paint: Paint, weight: number, stop = 1, steps = 75) {
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) ctx.lineTo(...point((stop * i) / steps));
    stroke(paint, weight);
  }

  function disk(x: number, y: number, radius: number) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, turn);
  }

  function circle(x: number, y: number, radius: number, paint: Paint, weight = 0) {
    disk(x, y, radius);
    if (weight) stroke(paint, weight);
    else {
      ctx.fillStyle = paint;
      ctx.fill();
    }
  }

  function glow(x: number, y: number, radius: number, tint: string, opacity = 0.65) {
    ctx.save();
    const fade = ctx.createRadialGradient(x, y, 0, x, y, radius);
    fade.addColorStop(0, tint);
    fade.addColorStop(1, tint + "00");
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha *= opacity;
    circle(x, y, radius, fade);
    ctx.restore();
  }

  function mark(x: number, y: number, text: string, dx: number, dy: number, tint = color) {
    glow(x, y, 23 * scale, tint);
    circle(x, y, 9 * scale, "#ffffff99", 1);
    circle(x, y, 4 * scale, "#fff");

    ctx.save();
    ctx.font = "500 " + (phone ? 11 : 17) + 'px "Geist Mono Variable", monospace';
    const labelWidth = ctx.measureText(text).width;
    const rightEdge = width - (phone ? 16 : 48);
    const leftEdge = phone ? 16 : 570;
    const space = labelWidth + (Math.abs(dx) + 23) * scale;
    let sign = Math.sign(dx);
    if (x + space > rightEdge) sign = -1;
    if (x - space < leftEdge) sign = 1;
    const endX = x + sign * Math.abs(dx) * scale;
    const endY = Math.max(phone ? 84 : 122, Math.min(phone ? 426 : 708, y + dy * scale));
    line(
      "#ffffffaa",
      1,
      [x + sign * 5 * scale, y + Math.sign(endY - y) * 5 * scale],
      [endX, endY],
      [endX + 15 * scale * sign, endY],
    );
    ctx.fillStyle = "#fff";
    ctx.shadowBlur = 8;
    ctx.shadowColor = "#010510";
    ctx.textAlign = sign < 0 ? "right" : "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, endX + 23 * scale * sign, endY);
    ctx.restore();
  }

  // Globe artwork shares a 1200 px coordinate space with 56 px of transparent atmosphere per side.
  function project(x: number, y: number): Point {
    return [centerX + (x - 600) * pixel, centerY + (y - 600) * pixel];
  }

  function onGlobe(paint: () => void) {
    ctx.save();
    disk(centerX, centerY, 544 * pixel);
    ctx.clip();
    paint();
    ctx.restore();
  }

  return {
    ctx,
    phone,
    color,
    scale,
    width,
    height,
    centerX,
    centerY,
    globeSize,
    random,
    line,
    trace,
    disk,
    circle,
    glow,
    mark,
    project,
    onGlobe,
  };
}

export type FilmCanvas = ReturnType<typeof filmCanvas>;
