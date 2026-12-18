import { parsePlace } from "./arrival";
import { SOURCE_NAMES, ago, coordinates, magnitude, place } from "./format";
import type { DiscoveriesData } from "./visitor/Discoveries";

export function LandingReport({ data }: { data: DiscoveriesData }) {
  const { key, reading } = data.quake ?? {};
  if (!key || !reading) return null;
  const full = place(reading.place).trim() || coordinates(reading);
  // Lead with the named region so narrow screens retain the location.
  const locality =
    parsePlace(full)?.name ??
    full.replace(
      /^near the (north|south|east|west) coast of (.+)$/i,
      (_, direction: string, region: string) => `${region} · ${direction.toLowerCase()} coast`,
    );
  const scale = reading.scale === "unknown" ? "" : reading.scale;
  const source = [SOURCE_NAMES[reading.source], scale].filter(Boolean).join(" · ");
  const iso = new Date(reading.time).toISOString();
  return (
    <button
      type="button"
      className="landing-report"
      title={`${full} · ${iso.slice(0, 16).replace("T", " ")} UTC`}
      onClick={() => data.inspect(key)}
    >
      <svg className="landing-wave" aria-hidden="true" viewBox="0 0 44 26" width="44" height="26" fill="none">
        <path
          d="M1 13h7l2-3 2 6 2-4 2 2 2-8 2 16 3-20 2 16 2-8 2 6 2-4 2 2 1-1h9"
          stroke="currentColor"
          strokeWidth="1.55"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <span className="quake-label" aria-hidden="true">
        Earthquake
      </span>
      <span className="landing-report-magnitude">{magnitude(reading)}</span>
      <span className="landing-report-copy">
        <strong>{locality}</strong>
        <small>
          {source} · <time dateTime={iso}>{ago(reading.time, data.now)}</time>
        </small>
      </span>
      <svg
        className="landing-report-arrow"
        width="16"
        height="16"
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M4 16 16 4M5 4h11v11"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="sr-only">Open earthquake report</span>
    </button>
  );
}
