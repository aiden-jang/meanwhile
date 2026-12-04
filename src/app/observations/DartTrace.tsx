import { useMemo } from "react";
import { HOUR, MINUTE } from "../../sources/observations/common";
import { tsunamiEpoch, type tsunamiBuoys } from "../../sources/observations/tsunamiRecord";

export type Buoy = (typeof tsunamiBuoys)[number];
export function timeUTC(at: number) {
  const iso = new Date(at).toISOString();
  const day = iso.slice(8, 10);
  return (day === "27" ? "" : day + " Feb · ") + iso.slice(11, 16) + " UTC";
}
const width = 480;
const duration = 24 * HOUR;
const x = (at: number) => 4 + ((at - tsunamiEpoch) / duration) * (width - 8);

export function DartTrace({
  buoy,
  at,
  sample,
  seek,
}: {
  buoy: Buoy;
  at: number;
  sample: readonly [number, number] | undefined;
  seek: (at: number) => void;
}) {
  const { line, y } = useMemo(() => {
    const values = buoy.samples.map(([, level]) => level);
    const low = Math.min(0, ...values),
      high = Math.max(0, ...values);
    const y = (value: number) => 60 - ((value - low) / (high - low || 1)) * 54;
    let previous = -Infinity;
    const line = buoy.samples
      .map(([when, level]) => {
        const move = when - previous > 5 * MINUTE;
        previous = when;
        return (move ? "M" : "L") + x(when).toFixed(2) + " " + y(level).toFixed(2) + (move ? "h.2" : "");
      })
      .join(" ");
    return { line, y };
  }, [buoy]);
  return (
    <div className="dart-trace">
      <svg viewBox="0 0 480 68" preserveAspectRatio="none" aria-hidden="true">
        <path className="dart-zero" d={`M4 ${y(0)} H476`} />
        <path className="dart-arrival" d={`M${x(buoy.arrivalAt)} 2 V65`} />
        <path className="dart-waveform" d={line} />
        <path className="dart-cursor" d={`M${x(at)} 2 V65`} />
        {sample && <circle cx={x(sample[0])} cy={y(sample[1])} r="3.6" />}
      </svg>
      <input
        type="range"
        aria-label="Scrub buoy record"
        min={0}
        max={24 * 60}
        step={1}
        value={Math.round((at - tsunamiEpoch) / MINUTE)}
        aria-valuetext={
          timeUTC(at) + (sample ? ", " + sample[1].toFixed(3) + " metres measured" : ", no nearby sample")
        }
        onChange={(event) => seek(tsunamiEpoch + event.currentTarget.valueAsNumber * MINUTE)}
      />
    </div>
  );
}
