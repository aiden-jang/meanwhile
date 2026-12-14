import type { CityName } from "./cityLight";

export const cues = [
  [364, "Dawn"],
  [720, "Noon"],
  [1068, "Dusk"],
  [1350, "Night"],
] as const;
export const dusk = cues[2][0];
export const swing = 52;
export const day = 24 * 60;
export function cueIndex(minute: number) {
  if (minute < 285 || minute >= 1185) return 3;
  if (minute < 535) return 0;
  return minute < 963 ? 1 : 2;
}

// The illustration follows September 24 in New York, when the clocks are 13 hours apart.
export function cityTime(city: CityName, minute: number) {
  const east = city === "tokyo";
  const total = Math.floor(minute) + (east ? 13 * 60 : 0);
  const local = total % day;
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    name: east ? "Tokyo" : "New York",
    hour: local / 60,
    time: pad(Math.floor(local / 60)) + ":" + pad(local % 60),
    label: (east ? "JST" : "EDT") + " · " + (total >= day ? "25" : "24") + " Sep",
  };
}
