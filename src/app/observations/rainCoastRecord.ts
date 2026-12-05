import classes from "../../sources/observations/rain-coast/classes.json";

export const rainArchiveId = "california-2023";
export const rainArchiveStart = Date.UTC(2023, 0, 5);
export const rainCadence = 30 * 60_000;
export const rainArchiveTimes = classes.map((_, i) => rainArchiveStart + i * rainCadence);
export const rainArchiveTarget = { lon: -126, lat: 38.2, zoom: 2.08 };
export const rainArchiveMap = { lon: -126, lat: 38.2, zoom: 2.08 };
export const rainCity = { lon: -122.45, lat: 37.75 };

export function rainRange(index: number) {
  const limits = classes[index];
  return limits
    ? `≈ ${limits[0]!.toFixed(1)}–${limits[1]!.toFixed(1)} mm/h`
    : "Below threshold or unavailable";
}

export function scanClock(at: number) {
  return new Date(at).toISOString().slice(11, 16);
}
