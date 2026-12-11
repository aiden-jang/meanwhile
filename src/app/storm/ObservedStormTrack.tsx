import { memo } from "react";
import { DEG } from "../../geo/sphere";
import type { GeoPoint } from "../observations/types";

const width = 246;
const height = 55;
const inset = 6;

export function projectObservedTrack(points: readonly GeoPoint[]) {
  const fixes = points.filter(({ lon, lat }) => Number.isFinite(lon) && Number.isFinite(lat));
  if (fixes.length < 2) return [];
  const meanLat = fixes.reduce((sum, fix) => sum + fix.lat, 0) / fixes.length;
  const lonScale = Math.cos(meanLat * DEG);
  let previousLon = fixes[0]!.lon;
  let west = Infinity,
    east = -Infinity,
    north = -Infinity,
    south = Infinity;
  const unwrapped = fixes.map(({ lon, lat }) => {
    const continuousLon = lon + 360 * Math.round((previousLon - lon) / 360);
    previousLon = continuousLon;
    const x = continuousLon * lonScale;
    west = Math.min(west, x);
    east = Math.max(east, x);
    north = Math.max(north, lat);
    south = Math.min(south, lat);
    return { x, lat };
  });
  if (west === east && north === south) return [];
  const scale = Math.min((width - 2 * inset) / (east - west), (height - 2 * inset) / (north - south));
  return unwrapped.map(({ x, lat }) => ({
    x: width / 2 + (x - (west + east) / 2) * scale,
    y: height / 2 - (lat - (north + south) / 2) * scale,
  }));
}

export const ObservedStormTrack = memo(function ObservedStormTrack({
  points,
}: {
  points: readonly GeoPoint[];
}) {
  const plot = projectObservedTrack(points);
  if (!plot.length) return null;
  const first = plot[0]!,
    last = plot[plot.length - 1]!;
  return (
    <svg
      className="observed-storm-track"
      width="100%"
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="North-up observed track. The open circle marks the first position and the filled circle marks the latest."
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <polyline
        points={plot.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ")}
        fill="none"
        strokeLinejoin="round"
      />
      <circle cx={first.x} cy={first.y} r="3" fill="var(--color-deck)" />
      <circle cx={last.x} cy={last.y} r="3" fill="currentColor" />
    </svg>
  );
});
