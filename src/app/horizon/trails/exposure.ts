import type { catalogueTracks } from "./projection";
export const shades = [0xbedffd, 0x82b6ff, 0xffc69c];

type Frame = Pick<ImageData, "width" | "height" | "data">;

// Sample the same pixels along the exposure, independent of
// playback speed. Rewinding removes exactly those same samples. Keeping the sum
// above 255 matters for overlapping bright stars when the user scrubs backwards.
export function exposure(frame: Frame, sky: ReturnType<typeof catalogueTracks>, scale: number) {
  const { groups, camera } = sky;
  const { width, height, data } = frame;
  const density = width / (2 * camera.x);
  const cx = width / 2 - 0.5,
    cy = camera.y * density - 0.5;
  const light = new Uint16Array(data.length);
  const quarter = Math.PI / 2;

  function add(i: number, w: number, sign: number, r: number, g: number, b: number) {
    data[i + 3] = 255;
    data[i] = light[i] = light[i]! + sign * Math.round(w * r);
    data[i + 1] = light[i + 1] = light[i + 1]! + sign * Math.round(w * g);
    data[i + 2] = light[i + 2] = light[i + 2]! + sign * Math.round(w * b);
  }

  const paths = groups.flatMap((tracks, i) => {
    const tint = shades[i % 3]!;
    const level = (Math.floor(i / 3) / 7) * scale;
    const power = (0.077 + level * level * 0.65) * (0.58 + 0.65 * level) * density;
    return tracks.map(({ angle, radius }) => ({
      angle,
      radius: radius * density,
      r: power * (tint >> 16),
      g: power * ((tint >> 8) & 255),
      b: power * (tint & 255),
    }));
  });
  let previous = 0;
  return (turn: number) => {
    // A long jump towards the start is cheaper to expose from black.
    if (Math.abs(turn) * 2 < Math.abs(previous)) {
      light.fill(0);
      data.fill(0);
      previous = 0;
    }
    const sign = Math.abs(turn) > Math.abs(previous) ? 1 : -1;
    const low = Math.min(previous, turn),
      high = Math.max(previous, turn);
    for (const { angle, radius, r, g, b } of paths) {
      let start = angle + low;
      const end = angle + high;
      // Split an arc where the tangent crosses 45°. Traverse the shallow axis
      // in whole pixels and interpolate light between the two nearest rows.
      let quadrant = Math.round(start / quarter);
      while (start < end) {
        const stop = Math.min(end, (quadrant + 0.5) * quarter);
        const across = quadrant % 2 !== 0;
        const edge = across ? cx : cy,
          base = across ? cy : cx;
        const side = (quadrant & 2) === 0 ? 1 : -1;
        const a = edge + radius * (across ? Math.cos(start) : Math.sin(start));
        const z = edge + radius * (across ? Math.cos(stop) : Math.sin(stop));
        const first = Math.max(0, Math.ceil(Math.min(a, z)));
        const last = Math.min(across ? width : height, Math.max(a, z));
        const limit = (across ? height : width) - 1;
        const stride = across ? width : 1;
        for (let k = first; k < last; k++) {
          const u = k - edge;
          const d = Math.sqrt(radius * radius - u * u);
          const v = base + side * d;
          if (v < 0 || v >= limit) continue;
          const j = Math.floor(v);
          const p = 4 * (across ? k + j * width : k * width + j);
          const weight = radius / d;
          add(p, (1 - (v - j)) * weight, sign, r, g, b);
          add(p + stride * 4, (v - j) * weight, sign, r, g, b);
        }
        start = stop;
        quadrant++;
      }
    }
    previous = turn;
  };
}
