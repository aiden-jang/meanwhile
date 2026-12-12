import { useLayoutEffect, useSyncExternalStore } from "react";
import {
  landingSolarTime,
  setSolarOffsetMinutes,
  solarOffsetMinutes,
  subscribeLandingSun,
} from "../globe/landingSolarClock";
import { geographicCoordinates } from "../globe/orbitReadout";
import { subsolarPoint } from "../geo/sun";
import { solarClockReading } from "./solarClockReading";
import "./landing-solar-range.css";

export function LandingSolarRange({ at }: { at: number }) {
  const offset = useSyncExternalStore(subscribeLandingSun, solarOffsetMinutes);
  useLayoutEffect(() => () => setSolarOffsetMinutes(0), []);
  const selected = landingSolarTime(at, offset);
  const { iso, clock, description } = solarClockReading(selected);
  return (
    <>
      <section className="landing-solar-bar" aria-label="Solar lighting">
        <label htmlFor="landing-solar-time">
          <svg
            viewBox="0 0 24 24"
            width="19"
            height="19"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.45"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="6.5" />
            <path d="M12 5.5a6.5 6.5 0 0 0 0 13Z" fill="currentColor" />
            <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
          </svg>
          Day–night
        </label>
        <input
          id="landing-solar-time"
          aria-label="Day–night time"
          aria-valuetext={description}
          aria-describedby="landing-solar-note"
          type="range"
          min={-360}
          max={360}
          step={1}
          value={offset}
          onChange={(event) => setSolarOffsetMinutes(event.currentTarget.valueAsNumber)}
        />
        <time dateTime={iso} title={description}>
          {clock}
        </time>
        <button
          id="landing-solar-now"
          type="button"
          data-current={offset === 0 || undefined}
          onClick={() => setSolarOffsetMinutes(0)}
          title="Reset sunlight to the current time"
        >
          <span>Now</span>
        </button>
        <span className="sr-only" id="landing-solar-note">
          The center marks the current time. Radar and reports keep their source times.
        </span>
      </section>
      <div className="landing-solar-position">
        <span>Sun overhead</span> <strong>{geographicCoordinates(subsolarPoint(selected))}</strong>
      </div>
    </>
  );
}
