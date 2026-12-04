import { useEffect, useId, useRef, useState } from "react";
import { archiveDuration, onsetSpan, timeAt, traceWidth, waves, waveTime } from "./waveRecordings";
import "./station-arrivals.css";

export function ArrivalTrace({
  first,
  second,
  index,
  seconds,
  select,
  seek,
}: {
  first: number;
  second: number;
  index: number;
  seconds: number;
  select: (index: number) => void;
  seek: (seconds: number) => void;
}) {
  const station = waves[index]!;
  const [full, setFull] = useState(false);
  const range = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const crop = full ? null : station.onset;
  const start = crop?.start ?? 0;
  const span = crop ? onsetSpan : archiveDuration;
  const x = (at: number) => ((at - start) * traceWidth) / span;
  const firstOnset = station.first;
  return (
    <section
      className="recorded-trace"
      aria-label="Station trace"
      data-second={index === second || undefined}
    >
      <div className="recorded-trace-title">
        <h3 ref={heading} tabIndex={-1}>
          {station.shortName}
        </h3>
        <span className="recorded-code">{station.id}</span>
      </div>
      <p>
        {station.name.slice(station.shortName.length + 2)} · {station.sid}
      </p>
      <div className="recorded-trace-meta">
        <span>Estimated onset</span>
        <strong>
          {firstOnset === null ? "Unclear" : `+${waveTime(firstOnset)} · ${timeAt(firstOnset)}`}
        </strong>
      </div>
      <div className="arrival-signal">
        <svg
          viewBox={`0 0 ${traceWidth} 100`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`${station.name}, normalized vertical motion`}
        >
          <path className="recorded-base" d="M0 25H570M0 50H570M0 75H570M142.5 0V100M285 0V100M427.5 0V100" />
          <path className={crop ? "sampled-onset" : undefined} d={crop?.path ?? station.archiveTrace} />
          {firstOnset !== null && <path className="recorded-onset" d={`M${x(firstOnset)} 0V100`} />}
          <path className="recorded-cursor" d={`M${x(seconds)} 0V100`} />
        </svg>
        <div className="recorded-ticks">
          <span>{timeAt(start).slice(0, 8)}</span>
          <span>{timeAt(start + span)}</span>
        </div>
      </div>
      <p>Vertical ground motion · scaled to this window</p>
      <div className="arrival-trace-clock">
        <label htmlFor={range}>Recording time</label>
        <output htmlFor={range}>{timeAt(seconds)}</output>
      </div>
      <input
        id={range}
        className="scrub-slider"
        type="range"
        min={start}
        max={start + span}
        step={1}
        value={seconds}
        aria-valuetext={timeAt(seconds)}
        onChange={(event) => seek(event.currentTarget.valueAsNumber)}
      />
      <div className="arrival-switches" role="group" aria-label="Station onsets">
        {[first, second]
          .sort((a, b) => (waves[a]!.first ?? Infinity) - (waves[b]!.first ?? Infinity))
          .map((value) => {
            const item = waves[value]!;
            return (
              <button
                type="button"
                key={item.id}
                aria-label={`Inspect ${item.id} onset`}
                aria-pressed={value === index}
                data-second={value === second || undefined}
                disabled={item.first === null}
                onClick={() => {
                  setFull(false);
                  select(value);
                }}
              >
                <strong>{item.id}</strong>
                <small>{item.first === null ? "Unclear" : "+" + waveTime(item.first)}</small>
              </button>
            );
          })}
      </div>
      {station.onset && (
        <button
          className="recorded-span"
          type="button"
          onClick={() => {
            if (full) seek(firstOnset!);
            setFull(!full);
          }}
        >
          {full ? "Return to estimated onset" : "Full 90-minute recording"}
        </button>
      )}
    </section>
  );
}
