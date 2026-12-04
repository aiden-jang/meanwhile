import { DEG, EARTH_RADIUS_KM } from "../../geo/sphere";
import type { DriftLeg } from "./types";

/** A north-up enlargement in local kilometres, independent of the world's projection. */
export function driftDrawing(leg: DriftLeg, width: number, height: number) {
  const origin = leg.points[0]!;
  const km = DEG * EARTH_RADIUS_KM;
  const points = leg.points.map(({ lat, lon }) => ({
    x: (((((lon - origin.lon) % 360) + 540) % 360) - 180) * km * Math.cos(leg.target.lat * DEG),
    y: (origin.lat - lat) * km,
  }));
  const east = points.map((p) => p.x),
    south = points.map((p) => p.y);
  const x = Math.min(...east),
    right = Math.max(...east),
    y = Math.min(...south),
    bottom = Math.max(...south);
  const scale = Math.min((width - 18) / Math.max(1, right - x), (height - 16) / Math.max(1, bottom - y));
  const positions = points.map((p) => ({
    x: width / 2 + (p.x - (x + right) / 2) * scale,
    y: height / 2 + (p.y - (y + bottom) / 2) * scale,
  }));
  const bar = [1, 2, 5, 10, 20, 50, 100, 200].filter((d) => d * scale <= width * 0.32).at(-1) ?? 1;
  return { positions, bar, barWidth: bar * scale };
}
