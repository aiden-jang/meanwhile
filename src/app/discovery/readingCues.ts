import { newYorkSmoke, smokeOpening } from "../../sources/observations/smokeRecord";

export const readingCues = [
  {
    trigger: "world-honolulu-harbor",
    title: "Honolulu Harbor",
    note: "Read the tide gauge",
    lon: -157.8645,
    lat: 21.3033,
    moment: { id: "tide", chapter: "oahu", choice: "1612340", at: Date.UTC(2025, 9, 9, 12) },
  },
  {
    trigger: "world-new-york-smoke",
    title: newYorkSmoke.label,
    note: "Smoke · June 2023",
    lon: newYorkSmoke.lon,
    lat: newYorkSmoke.lat,
    moment: { id: "smoke", choice: newYorkSmoke.id, at: smokeOpening },
  },
] as const;

export const isReadingCue = (trigger: string) => readingCues.some((cue) => cue.trigger === trigger);
