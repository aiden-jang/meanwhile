/* The only place hue is allowed to exist. See ARCHITECTURE.md#srcgloberampts. */

export type RampName = "thermal" | "cividis";

const STOPS: Record<RampName, readonly string[]> = {
  /** Default, for magnitude. Dark to hot, perceptually ordered. */
  thermal: ["#3B2A63", "#8A2F55", "#C7452F", "#E8791B", "#F5C242"],
  /** The same data, deuteranopia-safe by construction. */
  cividis: ["#00224E", "#35618F", "#7D8E92", "#B5A15B", "#FEE838"],
};

/**
 * The magnitude range the ramp spans. Not the range earthquakes occupy, which reaches past 9: almost
 * everything reported sits between 1 and 6, and stretching to 9 would spend most of the resolution on a band
 * that is empty for months. Above 7.5 the colour clamps and radius keeps growing.
 */
export const MAG_MIN = 1;
export const MAG_MAX = 7.5;

function hexToRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const colors = {
  thermal: STOPS.thermal.map(hexToRgb),
  cividis: STOPS.cividis.map(hexToRgb),
};

// The legend and the GPU texture interpolate the same display-space stops.
function sample(name: RampName, t: number) {
  const stops = colors[name];
  const p = Math.max(0, Math.min(1, t)) * (stops.length - 1);
  const lo = Math.min(stops.length - 2, Math.floor(p));
  const f = p - lo;
  const a = stops[lo]!;
  const b = stops[lo + 1]!;
  const mix = (i: number): number => Math.round(a[i]! + (b[i]! - a[i]!) * f);
  return [mix(0), mix(1), mix(2)];
}

export function rampColorAt(name: RampName, t: number): string {
  return "rgb(" + sample(name, t).join(", ") + ")";
}

export function rampPixels(name: RampName) {
  const width = 256;
  const data = new Uint8Array(width * 4);
  for (let i = 0; i < width; i++) {
    data.set(sample(name, i / (width - 1)), i * 4);
    data[i * 4 + 3] = 255;
  }
  return data;
}
