import type { HazardInput } from "./hazards";

type ReportLayer = keyof HazardInput;
const prefix = "meanwhile.gdacs.";
const lifetime = 24 * 60 * 60_000;

function validDate(value: number | null) {
  return value === null || (Number.isInteger(value) && Math.abs(value) <= 8.64e15);
}

export function readHazardReports<K extends ReportLayer>(layer: K) {
  try {
    const snapshot = JSON.parse(localStorage.getItem(prefix + layer) ?? "null");
    const age = Date.now() - snapshot?.at;
    if (!Number.isFinite(age) || age < 0 || age > lifetime || !Array.isArray(snapshot?.reports))
      return undefined;
    if (
      snapshot.reports.length > 200 ||
      !snapshot.reports.every(
        (item: HazardInput[K][number]) =>
          item &&
          typeof item.id === "string" &&
          Number.isFinite(item.lon) &&
          Math.abs(item.lon) <= 180 &&
          Number.isFinite(item.lat) &&
          Math.abs(item.lat) <= 90 &&
          (item.source == null || typeof item.source === "string") &&
          (!("eventName" in item) || typeof item.eventName === "string") &&
          (layer === "cyclones" || ("country" in item && typeof item.country === "string")) &&
          (layer !== "volcanoes" || ("name" in item && typeof item.name === "string")) &&
          validDate(item.endedAt) &&
          (layer === "volcanoes" || ("startedAt" in item && validDate(item.startedAt))) &&
          (layer !== "cyclones" ||
            ("track" in item && Array.isArray(item.track) && typeof item.name === "string")),
      )
    )
      return undefined;
    return { at: snapshot.at as number, reports: snapshot.reports as HazardInput[K] };
  } catch {
    return undefined;
  }
}

export function storeHazardReports<K extends ReportLayer>(layer: K, at: number, reports: HazardInput[K]) {
  const current = readHazardReports(layer);
  if (current && current.at > at) return;
  try {
    localStorage.setItem(prefix + layer, JSON.stringify({ at, reports }));
  } catch {
    // The current session can still use the reports when browser storage is unavailable.
  }
}
