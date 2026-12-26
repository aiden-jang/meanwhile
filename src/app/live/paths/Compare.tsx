import { PlaybackIcon } from "../../PlaybackIcon";
import { SaveView } from "./SaveView";
import { useMemo, useLayoutEffect, useRef, useState, useEffect, lazy, Suspense } from "react";
import { sunElevation } from "../../../geo/sun";
import type { SkyCity } from "../../../geo/tonight";
import { CityArt } from "../../elsewhere/city/CityArt";
import { landscape, lightHour } from "./landscape";
import { daylightChange, day } from "../replayWindow";
import { utc, editionDate } from "../moment";
import { byName, type Pair } from "./links";
import { Top, Choice, timeLabel, dateLabel } from "./Controls";
import { reportAnalytics } from "../../../../analytics/browser";
const Send = lazy(() => import("./Send"));
function Scenery({ city, time }: { city: SkyCity; time: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const hour = lightHour(city, time);
  const original = city.name === "New York" || city.name === "Tokyo";
  useLayoutEffect(() => {
    if (!original) landscape(ref.current!, city, time, hour);
  }, [time, city, hour, original]);
  return original ? (
    <CityArt city={city.name === "Tokyo" ? "tokyo" : "ny"} hour={hour} />
  ) : (
    <canvas aria-hidden="true" className="paint" ref={ref} />
  );
}
function Pane({
  name,
  time,
  onPick,
  other,
  index,
}: {
  name: string;
  time: number;
  onPick: (v: string) => void;
  other: string;
  index: number;
}) {
  const city = byName(name),
    day = sunElevation(city.lon, city.lat, time) >= -0.833;
  const next = useMemo(() => daylightChange(city, Math.floor(time / 60000) * 60000), [city, time]);
  const tag = day ? "Daylight" : "Night";
  return (
    <section data-long={name.length > 10 || undefined} className="pane">
      <Scenery city={city} time={time} />
      <div className="paneCopy">
        <Choice label={index ? "Second city" : "First city"} value={name} onPick={onPick} except={other} />
        <strong>{timeLabel(time, city.zone)}</strong>
        <span>
          {dateLabel(time, city.zone)} · {tag}
        </span>
      </div>
      <div className="sun-change">
        <svg viewBox="0 0 26 26" width="23" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M1 18h24M5 22h16M7 18a6 6 0 0 1 12 0M13 3v4M3 8l3 3M23 8l-3 3" />
        </svg>
        {next.event
          ? next.event + " at " + timeLabel(next.displayAt, city.zone)
          : day
            ? "Polar day"
            : "Polar night"}
      </div>
    </section>
  );
}

export function Compare({
  initial,
  home,
  tonight,
}: {
  initial: Pair;
  home: () => void;
  tonight: (pair: Pair) => void;
}) {
  const [pair, set] = useState([initial.first, initial.second]),
    [start] = useState(initial.at);
  const base = Math.floor(start / day) * day;
  const [min, seek] = useState((start - base) / 60000),
    [playing, play] = useState(false),
    [show, studio] = useState(false);
  const t = base + min * 60000;
  const counted = useRef(false);
  function complete() {
    if (!counted.current) reportAnalytics({ name: "pair_compared" });
    counted.current = true;
  }
  function update(next: string[]) {
    complete();
    set(next);
  }
  useEffect(() => {
    if (!playing) return;
    const i = setInterval(() => {
      if (!document.hidden) seek((v) => (v + 6) % 1440);
    }, 120);
    return () => clearInterval(i);
  }, [playing]);
  const pick = (i: number, name: string) => update(pair.map((s, k) => (i === k ? name : s)));
  if (show)
    return (
      <Suspense fallback={<button onClick={() => studio(false)}>Back to cities</button>}>
        <Send pair={{ first: pair[0], second: pair[1], at: t }} edit={() => studio(false)} home={home} />
      </Suspense>
    );
  return (
    <div className="duet">
      <Top
        home={home}
        label="Share pair ↗"
        action={() => {
          play(false);
          studio(true);
        }}
      >
        <SaveView
          label="pair"
          view={{ page: "pair", pair: { first: pair[0], second: pair[1], at: t } }}
          pause={() => play(false)}
        />
        <button className="textAction" onClick={() => tonight({ first: pair[0], second: pair[1], at: t })}>
          Tonight
        </button>
      </Top>
      <div className="panes">
        {pair.map((name, i) => (
          <Pane key={i} index={i} name={name} time={t} onPick={(v) => pick(i, v)} other={pair[1 - i]} />
        ))}
        <button className="swap" aria-label="Swap cities" onClick={() => update([pair[1], pair[0]])}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.6"
            fill="none"
            aria-hidden="true"
          >
            <path d="M3 8h17l-4-4M21 16H4l4 4" />
          </svg>
        </button>
      </div>
      <div className="barTime">
        <button
          className="primary"
          onClick={() => {
            complete();
            play(!playing);
          }}
        >
          <PlaybackIcon playing={playing} />
          {playing ? "Pause" : "Play day"}
        </button>
        <div className="track">
          <div>
            <span>{editionDate(t)}</span>
            <b>{utc(t)}</b>
          </div>
          <input
            type="range"
            min="0"
            max="1439"
            style={{ backgroundSize: (min / 1439) * 100 + "% 2px, 100% 2px, 100% 8px" }}
            aria-label="Shared clock"
            aria-valuetext={utc(t)}
            value={min}
            onInput={(e) => {
              play(false);
              complete();
              seek(e.currentTarget.valueAsNumber);
            }}
          />
        </div>
        <button
          className="textAction"
          onClick={() => {
            seek((start - base) / 60000);
            play(false);
          }}
        >
          Reset
        </button>
      </div>
    </div>
  );
}
