import scans from "./smoke-scans.json";

export const smokeBounds = [-91, 34, -60, 55] as const;
export const newYorkSmoke = { id: "new-york", label: "New York", lon: -74.006, lat: 40.7128, zoom: 2.85 };
export const smokeOpening = Number(scans[3]![0]);
export const smokeTrigger = "place-open-new-york-smoke";
export const smokeCities = [
  { id: "region", label: "Northeastern United States", lon: -76, lat: 43, zoom: 2.35 },
  { id: "quebec", label: "Québec City", lon: -71.208, lat: 46.8139, zoom: 2.85 },
  newYorkSmoke,
  { id: "philadelphia", label: "Philadelphia", lon: -75.164, lat: 39.9526, zoom: 2.85 },
] as const;
