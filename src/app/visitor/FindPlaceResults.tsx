import { alohaStation } from "../pacific/pacificMoment";
import type { ExploreTarget } from "./observatorySearch";

export function FindPlaceResults({
  places,
  primary,
  choose,
  explore,
}: {
  places: Extract<ExploreTarget, { kind: "place" }>[];
  primary: string | undefined;
  choose: (result: string, next: () => void) => void;
  explore: (target: ExploreTarget) => void;
}) {
  if (!places.length) return null;
  return (
    <section className="find-results" aria-label="Places">
      <h3>Places</h3>
      {places.map((place) => (
        <button
          type="button"
          className="find-result"
          key={place.name}
          data-find-primary={primary === `place:${place.name}` || undefined}
          data-find-result={`place:${place.name}`}
          onClick={() => choose(`place:${place.name}`, () => explore(place))}
        >
          <svg
            viewBox="0 0 20 20"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path d="M15.5 8c0 3.8-5.5 8-5.5 8S4.5 11.8 4.5 8a5.5 5.5 0 1 1 11 0Z" />
            <circle cx="10" cy="8" r="1.6" />
          </svg>
          <span>
            {place.name}
            {place.name === "San Francisco" && <small>Weather now and the January 2023 storm</small>}
            {place.name === alohaStation.name && <small>Live reports and the recorded ocean cast</small>}
          </span>
          <span aria-hidden="true">→</span>
        </button>
      ))}
    </section>
  );
}
