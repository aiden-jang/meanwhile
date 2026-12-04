import { swellBuoys } from "../observations/swellBuoys";
import type { Visit } from "../visitor/library";
import type { StoryPlace } from "./places";

export interface NamedReading extends StoryPlace {
  story: "swell" | "water";
  choice: string;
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

export function namedReading(terms: readonly string[]): NamedReading | undefined {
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
    position: { moment: { id: site.story, choice: site.choice, map } },
  };
}
