import type { GeoPoint } from "../app/observations/types";

export function wrapSegment(a: GeoPoint, b: GeoPoint, draw: (p: GeoPoint, q: GeoPoint) => void) {
  const delta = b.lon - a.lon;
  if (Math.abs(delta) <= 180) {
    draw(a, b);
    return;
  }
  const edge = delta < 0 ? 180 : -180;
  const t = (edge - a.lon) / (delta + edge * 2);
  const at = {
    lon: edge,
    lat: a.lat + (b.lat - a.lat) * t,
    lift: (a.lift ?? 0) * (1 - t) + (b.lift ?? 0) * t,
  };
  draw(a, at);
  draw({ ...at, lon: -edge }, b);
}
