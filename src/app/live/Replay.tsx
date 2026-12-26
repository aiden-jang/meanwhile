import { PlaybackIcon } from "../PlaybackIcon";
import { useEffect, useMemo, useState } from "react";
import { day, replayStops, replayWindow } from "./replayWindow";
import { EarthPin, Sheet } from "./EarthControls";
import { type EarthProps } from "./EarthView";
import { makeMoment, editionDate, utc } from "./moment";
import { useReducedMotion } from "./useLiveTour";
import { KeepLive } from "./KeepLive";
import type { LiveShelf } from "./useLiveShelf";
const origin = { lon: 0, lat: 15 };
export function Replay({ live, go, shelf }: EarthProps & { shelf: LiveShelf }) {
  const [end] = useState(live.app.discoveries.now);
  const { snapshot, store } = live;
  const { events, start, comparison, partial } = useMemo(
    () => replayWindow(store, snapshot, end),
    [store, snapshot, end],
  );
  const reduced = useReducedMotion();
  const [playing, play] = useState(!reduced);
  const [at, set] = useState(start);
  const [panel, show] = useState<"compare" | "reading" | null>(null);
  const stops = useMemo(() => replayStops(events), [events]);
  const [selection, select] = useState<string | null>(null);
  const [highlights, highlight] = useState(!reduced);
  const current =
    (selection && events.find((r) => r.source + ":" + r.id === selection)) ||
    (highlights ? stops : events).filter((r) => r.time <= at).at(-1);
  const moment = useMemo(
    () => (current ? makeMoment({ now: end, quake: { key: current.id, reading: current } }) : null),
    [current, end],
  );
  const point = moment?.stops[0];
  useEffect(() => {
    if (!playing) return;
    const pause = () => play(false);
    const id = setInterval(() => set((t) => Math.min(end, t + day / 240)), 100);
    document.addEventListener("visibilitychange", pause);
    const el = document.querySelector("#globe-view canvas");
    el?.addEventListener("pointerdown", pause);
    el?.addEventListener("wheel", pause);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", pause);
      el?.removeEventListener("pointerdown", pause);
      el?.removeEventListener("wheel", pause);
    };
  }, [playing, end]);
  useEffect(() => {
    if (at >= end || reduced) play(false);
  }, [end, at, reduced]);
  function scrub(t: number, report?: typeof current) {
    highlight(false);
    select(report ? report.source + ":" + report.id : null);
    play(false);
    set(t);
  }
  const read = () => {
    if (current) {
      scrub(current.time, current);
      show("reading");
    }
  };
  const index = current ? events.indexOf(current) : -1;
  const next = events[index + 1];
  const prev = events[index - 1];
  const ticks = events.filter((_, i) => i % Math.max(1, Math.ceil(events.length / 14)) === 0);
  return (
    <>
      <EarthPin
        live={live}
        aim={point ?? origin}
        at={at}
        label={point ? point.tag + " · " + point.clock : "UTC"}
        open={point ? read : () => scrub(next?.time ?? end, next)}
      />
      <div className="live-feature">
        <div className="live-when">
          24 hours{" "}
          <span>
            {editionDate(at)} · {utc(at)}
          </span>
        </div>
        <h2 data-length={(point?.name.length ?? 0) > 10 ? "long" : "short"}>{point?.name ?? "Earth"}.</h2>
        <p>
          {point
            ? point.description
            : next
              ? "First report at " + utc(next.time) + "."
              : partial
                ? "Waiting for complete earthquake coverage."
                : "No matching reports."}
        </p>
        {point && (
          <button className="replay-source" onClick={read}>
            {point.source} · {point.clock} ↗
          </button>
        )}
        <div className="live-actions">
          {!reduced && (
            <button
              className="live-take"
              onClick={() => {
                if (at >= end) set(start);
                if (!playing) {
                  select(null);
                  highlight(true);
                }
                play(!playing);
              }}
            >
              <PlaybackIcon playing={playing} ended={at >= end} />
              {playing ? "Pause" : at >= end ? "Replay" : "Play"}
            </button>
          )}
          {comparison && (
            <button
              onClick={() => {
                play(false);
                show("compare");
              }}
            >
              Compare days ↗
            </button>
          )}
          <button onClick={() => go("earth")}>My Earth</button>
        </div>
      </div>
      <div className="earth-rail">
        <div>
          <b>{playing ? "Replay highlights" : "Earth in motion"}</b>
          <small>USGS + EMSC · M3.5+{partial ? " · Partial coverage" : ""}</small>
        </div>
        <div className="earth-track">
          {ticks.map((r) => (
            <i key={r.source + r.id} style={{ left: ((r.time - start) / day) * 100 + "%" }} />
          ))}
          <input
            aria-label="Replay time"
            aria-valuetext={editionDate(at) + " " + utc(at)}
            type="range"
            min={start}
            max={end}
            step={60000}
            value={at}
            onInput={(e) => scrub(e.currentTarget.valueAsNumber)}
          />
        </div>
        <div>
          {[0, 1, 2, 3, 4].map((i) => (
            <small key={i}>{utc(start + (i * day) / 4).slice(0, 5)}</small>
          ))}
        </div>
        <div>
          <button disabled={!prev} onClick={() => prev && scrub(prev.time, prev)}>
            ← Previous report
          </button>
          <button disabled={!next} onClick={() => next && scrub(next.time, next)}>
            Next report →
          </button>
        </div>
      </div>
      {panel === "compare" && comparison && (
        <Sheet title="Compare days" close={() => show(null)}>
          <small className="live-kicker">{comparison.agency.toUpperCase()} · Worldwide · M3.5+</small>
          <h2>Two days.</h2>
          <p>Earthquakes reported in each 24-hour window ending at {utc(end)}.</p>
          {[comparison.previous, comparison.today].map((n, i) => (
            <div className="earth-count" key={i}>
              <small>{editionDate(i ? end : start)}</small>
              <meter min={0} max={Math.max(comparison.previous, comparison.today, 1)} value={n} />
              <b>{n}</b>
            </div>
          ))}
          <p>Only this agency’s readings are counted. The replay shows each agency’s account separately.</p>
          <button
            className="live-take"
            onClick={() => {
              show(null);
              scrub(start);
            }}
          >
            Back to the start
          </button>
        </Sheet>
      )}
      {panel === "reading" && point && moment && (
        <Sheet title="Recorded report" close={() => show(null)}>
          <small className="live-kicker">{point.source}</small>
          <h2>{point.name}.</h2>
          <p>
            {editionDate(moment.at)} · {point.clock}
            <br />
            {point.note}
          </p>
          <KeepLive shelf={shelf} entry={{ snapshot: moment.snapshot, index: 0 }} label="Save moment" />
        </Sheet>
      )}
    </>
  );
}
