import { MAG_MAX, MAG_MIN, rampColorAt, type RampName } from "../globe/ramp";
import type { Nearby } from "./nearby";
import { MIN_AFTER, observed, reference, staircase } from "./omori";

/* The pinned event inside its own sequence. See ARCHITECTURE.md#srcappsequencetsx. */

const HEIGHT = 40;
const DECAY_HEIGHT = 28;

export function sequenceSpan(ms: number): string {
  const hours = Math.abs(ms) / 3_600_000;
  if (hours < 1) return `${Math.max(1, Math.round(Math.abs(ms) / 60_000))}m`;
  return `${hours < 10 ? hours.toFixed(1) : Math.round(hours)}h`;
}

function timeAxis(sequence: Nearby["sequence"]) {
  const first = Math.min(0, sequence[0]?.at ?? 0);
  const last = Math.max(0, sequence[sequence.length - 1]?.at ?? 0);
  // Inset the ends so the first and last ticks remain fully visible.
  const x = (at: number) => (first === last ? 50 : 1.5 + ((at - first) / (last - first)) * 97);
  return { first, last, x };
}

export function Sequence({ sequence, ramp }: { sequence: Nearby["sequence"]; ramp: RampName }) {
  const { first, last, x } = timeAxis(sequence);
  return (
    <figure data-ramp className="rp-chart" aria-label="Nearby events by time and magnitude">
      <div className="relative" aria-hidden="true" style={{ height: HEIGHT }}>
        {sequence.map(({ key, at, magnitude }) => (
          <span
            key={key}
            className="absolute bottom-0 w-[2px] -translate-x-1/2 rounded-[1px]"
            style={{
              left: `${x(at)}%`,
              height: Math.max(
                4,
                Math.round(Math.sqrt(Math.max(0, magnitude - MAG_MIN) / (MAG_MAX - MAG_MIN)) * HEIGHT),
              ),
              background: rampColorAt(ramp, (magnitude - MAG_MIN) / (MAG_MAX - MAG_MIN)),
              opacity: 0.75,
            }}
          />
        ))}
        <span
          className="absolute bottom-0 w-[2px] -translate-x-1/2 bg-ink"
          style={{ left: `${x(0)}%`, height: HEIGHT }}
        />
      </div>
      <figcaption
        className={`flex font-mono text-faint ${first === last ? "justify-center" : "justify-between"}`}
      >
        <span>{first < 0 ? `${sequenceSpan(first)} before` : "this event"}</span>
        {first !== last && <span>{last > 0 ? `${sequenceSpan(last)} after` : "this event"}</span>}
      </figcaption>
    </figure>
  );
}

export function SequenceDecay({ sequence }: { sequence: Nearby["sequence"] }) {
  const after = observed(sequence);
  if (after.length < MIN_AFTER) return null;
  const total = after.length;
  const curve = reference(after[total - 1]!.at, total);
  const { x } = timeAxis(sequence);
  const y = (n: number) => DECAY_HEIGHT - (n / total) * (DECAY_HEIGHT - 2) - 1;
  const path = (points: readonly { at: number; n: number }[]) =>
    points.map((point) => `${x(point.at)},${y(point.n)}`).join(" ");

  return (
    <>
      <div className="relative mt-2" style={{ height: DECAY_HEIGHT }}>
        <svg
          className="absolute inset-0 h-full w-full overflow-visible"
          preserveAspectRatio="none"
          viewBox={`0 0 100 ${DECAY_HEIGHT}`}
          aria-hidden="true"
        >
          <polyline
            points={path(curve)}
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
            className="text-faint"
          />
          <polyline
            points={path(staircase(after))}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.25}
            vectorEffect="non-scaling-stroke"
            className="text-ink"
          />
        </svg>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-faint">
        The solid line counts the nearby events recorded after this quake. The dashed one is Omori's law,
        which says the rate falls as one over the time since, drawn to the same total.
      </p>
    </>
  );
}
