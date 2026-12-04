import type { GeoPoint } from "./types";

export interface SwellStep {
  at: number;
  height: number | null;
  direction: number | null;
}

export interface SwellStation extends GeoPoint {
  id: string;
  name: string;
  steps: readonly SwellStep[];
}

export function compassFrom(degrees: number) {
  const compass = [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ];
  return compass[Math.round(degrees / 22.5) % compass.length];
}
