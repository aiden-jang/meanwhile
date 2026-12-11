import type { Quake, Reading, Revision } from "../data/types";
import { distanceKm } from "../geo/sphere";
import { EventTime } from "./EventTime";
import { coordinates, SOURCE_NAMES } from "./format";

function revisionText(reading: Reading, revision: Revision): string {
  const changes: string[] = [];
  if (revision.fromMagnitude !== reading.magnitude) {
    changes.push(`M ${revision.fromMagnitude.toFixed(1)} → M ${reading.magnitude.toFixed(1)}`);
  }
  const depth = Number.isFinite(reading.depthKm) ? reading.depthKm : null;
  if (revision.fromDepthKm !== depth) {
    const firstDepth = revision.fromDepthKm === null ? "no depth" : `${Math.round(revision.fromDepthKm)} km`;
    const latestDepth = depth === null ? "depth unreported" : `${Math.round(depth)} km deep`;
    changes.push(`${firstDepth} → ${latestDepth}`);
  }
  // A later revision can restore the initial values.
  const account = changes.length ? `first said ${changes.join(", ")}` : "returned to its first estimate";
  return revision.count > 1 ? `${account} · ${revision.count} changes` : account;
}

function comparison(a: Reading, b: Reading): string {
  const km = distanceKm(a.lon, a.lat, b.lon, b.lat);
  const seconds = Math.abs(a.time - b.time) / 1000;
  const difference = Math.abs(a.magnitude - b.magnitude);
  const sameScale =
    a.scale !== "unknown" && a.scale !== "" && a.scale.toLowerCase() === b.scale.toLowerCase();
  if (sameScale && km < 1 && seconds < 1 && difference < 0.05)
    return "They agree to the precision they publish.";
  const location = `They place it ${km.toFixed(1)} km and ${seconds.toFixed(1)} s apart`;
  if (!sameScale) return location + ".";
  return (
    location +
    (difference < 0.05 ? ", on the same magnitude." : `, ${difference.toFixed(1)} apart on magnitude.`)
  );
}

export function QuakeSourceDetails({ quake }: { quake: Quake }) {
  const { primary, readings } = quake;
  const [a, b] = readings;
  const revisions = readings.flatMap((reading) =>
    reading.revision ? [{ reading, note: revisionText(reading, reading.revision) }] : [],
  );
  const status = revisions.length ? "revised" : primary.review;
  const agencies = readings.map((r) => SOURCE_NAMES[r.source]).join(" + ");
  const networks = readings
    .map((r) => (r.network ? `${SOURCE_NAMES[r.source]} (${r.network})` : SOURCE_NAMES[r.source]))
    .join(" + ");
  return (
    <details key={quake.key} className="rp-sources">
      <summary>
        Source details
        <span className="rp-disclosure-meta">
          {agencies}
          {status && ` · ${status}`}
        </span>
      </summary>
      <dl>
        <div className="flex items-baseline justify-between gap-3 py-[5px]">
          <dt className="text-[11px] text-dim">Reported by</dt>
          <dd className="text-right font-mono text-[12px] text-ink">{networks}</dd>
        </div>
        {primary.review && (
          <div className="flex items-baseline justify-between gap-3 py-[5px]">
            <dt className="text-[11px] text-dim">Review</dt>
            <dd className="text-right font-mono text-[12px] text-ink">
              {readings.length > 1 && `${SOURCE_NAMES[primary.source]} · `}
              {primary.review === "automatic" ? "automatic, may still change" : "checked by a person"}
            </dd>
          </div>
        )}
      </dl>
      {a && b && (
        <div className="mt-4">
          <div className="label">Both agencies reported this</div>
          <div className="mt-2 border-l border-hairline pl-3">
            <p className="text-[12px] leading-relaxed text-ink">{comparison(a, b)}</p>
            <p className="mt-2 text-[11px] leading-relaxed text-faint">
              The marker uses the {SOURCE_NAMES[primary.source]} reading.
            </p>
          </div>
          {readings.map((reading) => (
            <div
              key={reading.source}
              className="agency-reading mt-2 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[12px] text-dim"
            >
              <span className="text-ink">{SOURCE_NAMES[reading.source]}</span>
              <span className="text-right">
                M {reading.magnitude.toFixed(1)}{" "}
                {reading.scale && reading.scale !== "unknown" ? reading.scale : "(scale not reported)"}
              </span>
              <span className="min-w-0 text-[10.5px]">{coordinates(reading)}</span>
              <span className="text-right text-[10.5px] text-faint">
                <EventTime at={reading.time} compact />
              </span>
            </div>
          ))}
        </div>
      )}
      {revisions.length > 0 && (
        <div className="mt-2 border-l border-hairline pl-2.5">
          {revisions.map(({ reading, note }) => (
            <p key={reading.source} className="text-[11px] leading-relaxed text-dim">
              <span className="text-ink">{SOURCE_NAMES[reading.source]}</span> {note}
            </p>
          ))}
          <p className="mt-1.5 text-[11px] leading-relaxed text-faint">
            Agencies can revise their initial estimates as they review the event.
          </p>
        </div>
      )}
    </details>
  );
}
