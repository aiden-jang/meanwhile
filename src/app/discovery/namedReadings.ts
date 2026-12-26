import { swellBuoys } from "../observations/swellBuoys";
import type { Visit } from "../visitor/library";
import { northernSky, southernSky, type StoryPlace } from "./places";

export interface NamedReading extends StoryPlace {
  story: "swell" | "water" | "deep" | "epic" | "rain" | "midnight" | "trails";
  choice: string;
  at?: number;
}

const buoys: NamedReading[] = swellBuoys.map(({ id, label, lon, lat }) => ({
  story: "swell",
  choice: id,
  label,
  lon,
  lat,
}));

// These are the midpoints of the GRACE sampling boxes shown in Water Weight.
const regions: NamedReading[] = [
  { story: "water", choice: "Central Valley", label: "Central Valley", lon: -120.5, lat: 37 },
  { story: "water", choice: "Northern California", label: "Northern California", lon: -122, lat: 40 },
];

// Each shortcut carries the same place and sample used by its story, including
// the reconstructed position (rather than present-day Rio) for the Pangaea stop.
const fieldStops: ReadonlyArray<NamedReading & { match: RegExp }> = [
  {
    match: /\bpangaea\b/,
    story: "deep",
    choice: "Rio de Janeiro",
    label: "Pangaea · Rio’s plate",
    at: 23,
    lon: -22.6913,
    lat: -47.4586,
  },
  {
    match: /\brio(?: de janeiro)?\b/,
    story: "deep",
    choice: "Rio de Janeiro",
    label: "Rio de Janeiro",
    at: 0,
    lon: -43.17,
    lat: -22.91,
  },
  { match: /\baccra\b/, story: "deep", choice: "Accra", label: "Accra", at: 0, lon: -0.2, lat: 5.96 },
  {
    match: /\bmoon (?:crossing|transit)\b/,
    story: "epic",
    choice: "transit",
    label: "Moon transit · July 2015",
    at: Date.UTC(2015, 6, 16, 21, 37, 9),
    lon: -133.216176,
    lat: 15.094227,
  },
  {
    match: /\bcalifornia storm\b|\bsan francisco\b/,
    story: "rain",
    choice: "california-2023",
    label: "California storm · San Francisco",
    at: Date.UTC(2023, 0, 5),
    lon: -122.45,
    lat: 37.75,
  },
  { match: /\bmay\b/, story: "midnight", choice: "may", ...northernSky },
  { match: /\b(june|solstice)\b/, story: "midnight", choice: "june", ...northernSky },
  { match: /\baugust\b/, story: "midnight", choice: "august", ...northernSky },
  {
    match: /\b(ushuaia|argentina|south(?:ern)?|sigma octantis)\b/,
    story: "trails",
    choice: "south",
    ...southernSky,
  },
  {
    match: /\b(tromso|norway|north(?:ern)? (sky|hemisphere|celestial|pole|star)|polaris)\b/,
    story: "trails",
    choice: "north",
    ...northernSky,
  },
];

export function namedReading(terms: readonly string[]): NamedReading | undefined {
  const stop = fieldStops.find(({ match }) => match.test(terms.join(" ")));
  if (stop) return stop;
  const candidates = [...buoys, ...regions].filter(({ label, choice }) => {
    const words = label.toLowerCase().split(/[ ,]+/);
    return terms.some(
      (term) =>
        term === choice ||
        (term.length >= 3 &&
          words.some((word) => word !== "california" && word !== "point" && word.startsWith(term))),
    );
  });
  return candidates.length === 1 ? candidates[0] : undefined;
}

export function openNamedReading(site: NamedReading, map: boolean): Visit {
  return {
    id: site.story,
    seen: Date.now(),
    position: {
      moment: { id: site.story, choice: site.choice, ...(site.at !== undefined ? { at: site.at } : {}), map },
    },
  };
}
