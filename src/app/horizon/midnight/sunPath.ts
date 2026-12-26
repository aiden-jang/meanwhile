import { horizontal } from "../../../geo/nightWindow";
import { solarHour, subsolarPoint } from "../../../geo/sun";
import { skyCities } from "../../tonight/cities";

export const midnightSite = skyCities.find((city) => city.name === "Tromsø")!;
export const horizon = 0.565;

function night(id: string, day: number, month: number, label: string) {
  // The Sun passes due north at local apparent midnight. Oslo time includes daylight saving.
  let center = Date.UTC(2026, month - 1, day);
  for (let i = 0; i < 3; i++) {
    const offset = ((solarHour(midnightSite.lon, center) + 12) % 24) - 12;
    center -= offset * 3_600_000;
  }
  center = Math.round(center);
  const half = 4 * 3_600_000;
  return { id, label, start: center - half, end: center + half };
}

export const midnightDates = [
  night("june", 21, 6, "21 June"),
  night("may", 10, 5, "10 May"),
  night("august", 21, 8, "21 August"),
];

export function midnightReading(index: number, p: number) {
  const { start, end } = midnightDates[index] ?? midnightDates[0]!;
  const at = start + Math.round(Math.max(0, Math.min(1, p)) * (end - start));
  return { at, ...horizontal(midnightSite, subsolarPoint(at)) };
}

export function project(width: number, height: number, azimuth: number, altitude: number) {
  const bearing = ((azimuth + 180) % 360) - 180;
  return {
    x: width * (0.5 + bearing / 196),
    y: height * (horizon - altitude / 44),
    visible: altitude >= 0,
  };
}

export function midnightPosition(width: number, height: number, index: number, p: number) {
  const { azimuth, altitude } = midnightReading(index, p);
  return project(width, height, azimuth, altitude);
}
