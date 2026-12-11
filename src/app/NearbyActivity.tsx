import type { Store } from "../data/store";
import type { Quake } from "../data/types";
import type { RampName } from "../globe/ramp";
import { place } from "./format";
import { NEARBY_KM, stepsFrom, type Nearby } from "./nearby";
import { Sequence, SequenceDecay, sequenceSpan } from "./Sequence";
import { createSequenceRun } from "./sequenceReplay";
import type { StartInspection } from "./useEventInspection";

interface NearbyActivityProps {
  nearby: Nearby;
  quake: Quake;
  store: Store;
  ramp: RampName;
  onReplay: StartInspection | null;
  onSelect: (key: string) => void;
}

function activityCount({ count, before, after, sequence }: Nearby) {
  if (!count) return { label: `No other matching reports within ${NEARBY_KM} km.` };
  const events = count === 1 ? "event" : "events";
  // The store's after count includes matching timestamps. Only strictly later reports support “after”.
  let simultaneous = 0;
  while (sequence[before + simultaneous]?.at === 0) simultaneous++;
  const later = after - simultaneous;
  if (count === simultaneous) return { label: `${count} other ${events} at the same recorded time` };
  if (count === before || count === later) {
    const direction = before === count ? "earlier" : "later";
    return { label: `${count} ${direction} ${events} in this window` };
  }
  const breakdown = [
    before > 0 && `${before} before`,
    simultaneous > 0 && `${simultaneous} at the same time`,
    later > 0 && `${later} after`,
  ]
    .filter(Boolean)
    .join(" · ");
  return { label: `${count} other ${events} in this window`, breakdown };
}

export function NearbyActivity({ nearby, quake, store, ramp, onReplay, onSelect }: NearbyActivityProps) {
  const { label, breakdown } = activityCount(nearby);
  const { earlier, later } = stepsFrom(nearby.sequence);
  const largestAt = nearby.largestAt;
  const count = <p className="rp-count">{label}</p>;
  return (
    <section className="rp-near" aria-label="Nearby activity">
      <div className="rp-section-head">
        <h3>Nearby activity</h3>
        <span className="rp-radius">{NEARBY_KM} km radius</span>
      </div>
      {onReplay && nearby.count > 0 ? (
        <div className="rp-count-line">
          {count}
          <button
            type="button"
            className="rp-replay"
            onClick={(event) => {
              const run = createSequenceRun(quake, nearby, store, ramp);
              if (run) onReplay(run, event.currentTarget);
            }}
          >
            Replay sequence
          </button>
        </div>
      ) : (
        count
      )}
      {breakdown && <p className="rp-split">{breakdown}</p>}
      {nearby.count > 0 && (
        <>
          <Sequence sequence={nearby.sequence} ramp={ramp} />
          {(earlier || later) && (
            <div className="rp-navigate">
              {earlier && (
                <button type="button" onClick={() => onSelect(earlier.key)}>
                  ← Previous · M{earlier.magnitude.toFixed(1)}
                  <span className="sr-only">. Go to the previous event in this sequence.</span>
                </button>
              )}
              {later && (
                <button type="button" onClick={() => onSelect(later.key)}>
                  Next · M{later.magnitude.toFixed(1)} →
                  <span className="sr-only">. Go to the next event in this sequence.</span>
                </button>
              )}
            </div>
          )}
          <details className="rp-near-reports" key={quake.key}>
            <summary>
              Nearby reports
              <span className="rp-disclosure-meta">
                {nearby.notable.length === 1 ? "1 report" : `Top ${nearby.notable.length} by magnitude`}
              </span>
            </summary>
            {nearby.largest !== null && largestAt !== null && nearby.largest > quake.primary.magnitude && (
              <p className="mt-2 text-[11px] leading-relaxed text-dim">
                The largest nearby was M {nearby.largest.toFixed(1)},{" "}
                {largestAt === 0
                  ? "at the same recorded time"
                  : `${sequenceSpan(largestAt)} ${largestAt < 0 ? "before this one" : "after it"}`}
                .
              </p>
            )}
            {nearby.notable.map(({ quake: other, km }) => (
              <button
                key={other.key}
                type="button"
                onClick={() => onSelect(other.key)}
                className="-mx-1 flex w-[calc(100%+0.5rem)] cursor-pointer items-baseline gap-2 rounded-[2px] px-1 py-1 text-left transition-colors hover:bg-raised"
              >
                <span className="w-[32px] shrink-0 font-mono text-[12px] text-ink">
                  {other.primary.magnitude.toFixed(1)}
                </span>
                <span className="min-w-0 flex-1 truncate text-[11px] text-dim">
                  {place(other.primary.place).trim() || "Unnamed epicentre"}
                </span>
                <span className="shrink-0 font-mono text-[10.5px] text-faint">{Math.round(km)} km</span>
              </button>
            ))}
            <SequenceDecay sequence={nearby.sequence} />
          </details>
        </>
      )}
    </section>
  );
}
