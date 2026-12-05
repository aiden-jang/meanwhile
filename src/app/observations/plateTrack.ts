import type { GeoPoint } from "./types";

export interface PlateTrack {
  name: string;
  fixes: readonly (GeoPoint & { at: number; age: number })[];
}

export function plateCenter(points: readonly GeoPoint[]) {
  const first = points[0];
  if (!first) return { lon: -24, lat: -1 };
  let west = first.lon,
    east = west,
    south = first.lat,
    north = south,
    previous = west;
  for (const { lon, lat } of points) {
    const unwrapped = previous + ((lon - previous + 540) % 360) - 180;
    west = Math.min(west, unwrapped);
    east = Math.max(east, unwrapped);
    south = Math.min(south, lat);
    north = Math.max(north, lat);
    previous = unwrapped;
  }
  return { lon: (((west + east) / 2 + 540) % 360) - 180, lat: (south + north) / 2 };
}
