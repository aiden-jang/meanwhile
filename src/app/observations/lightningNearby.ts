import { distanceKm } from "../../geo/sphere";
import type { ObservationFrame } from "./types";

export function nearbyFlashes(point: { lon: number; lat: number }, frame: ObservationFrame) {
  let nearest = point;
  let least = Infinity;
  let count = 0;
  for (const mark of frame.marks ?? []) {
    const km = distanceKm(point.lon, point.lat, mark.lon, mark.lat);
    if (km <= 160) {
      count++;
      if (km < least) {
        nearest = mark;
        least = km;
      }
    }
  }
  return { nearest, count };
}
