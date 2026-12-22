import { useLayoutEffect, useRef, useState } from "react";
import { setDaylightSplit } from "../../../globe/daylightSplit";
import { useLiveTour } from "../useLiveTour";
import type { LiveProps } from "../liveProps";
import { utc, editionDate } from "../moment";
import type { HistoryView } from "./kept";
import { Top } from "./Controls";
import { SaveView } from "./SaveView";
import "./compare-light.css";
export function CompareLight({
  live,
  initial,
  time,
  pick,
  site,
  aim,
  home,
  close,
}: {
  live: LiveProps;
  initial: HistoryView | undefined;
  time: number;
  pick: (v: string) => void;
  site: string;
  aim: { lon: number; lat: number };
  home: () => void;
  close: () => void;
}) {
  const [split, set] = useState(initial?.split ?? 50);
  const [reference] = useState(() => initial?.reference || Math.floor(Date.now() / 60000) * 60000);
  const [start] = useState(time);
  const [place] = useState(initial?.focus ?? { site, lon: aim.lon, lat: aim.lat });
  const marker = useRef<HTMLDivElement>(null);
  const { world } = live.app;
  const { setDisplayTime } = live;
  useLiveTour(world, live.moment, live.hold, live.release, 0, place, true);
  useLayoutEffect(() => {
    setDisplayTime(reference);
    return () => setDisplayTime(null);
  }, [setDisplayTime, reference]);
  useLayoutEffect(() => {
    const update = () => {
      const x = marker.current!.getBoundingClientRect().left;
      setDaylightSplit({ at: time, x });
      world?.wake();
    };
    update();
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      setDaylightSplit(null);
      world?.wake();
    };
  }, [time, split, world]);
  const year = new Date(reference).getUTCFullYear() - 1;
  const options = [
    ...new Set(
      [start, Date.UTC(year, 5, 21), Date.UTC(year, 11, 21)].map((t) =>
        new Date(t).toISOString().slice(0, 10),
      ),
    ),
  ];
  return (
    <div className="geo lightCompare">
      <Top home={home} action={close} label="Time machine">
        <SaveView
          label="comparison"
          view={{ page: "archive", history: { at: time, split, reference, focus: place } }}
        />
      </Top>
      <section>
        <small>Time machine · {place.site}</small>
        <h1>Then &amp; now.</h1>
        <p>Drag across Earth to compare daylight at two moments.</p>
        <div className="pickDate">
          {options.map((d) => (
            <button key={d} aria-pressed={new Date(time).toISOString().startsWith(d)} onClick={() => pick(d)}>
              {editionDate(Date.parse(d))}
            </button>
          ))}
        </div>
        <p className="lightNote">Calculated sunlight on the same terrain. Eclipse shadows are excluded.</p>
        {!world && (
          <p role="status">The globe is unavailable. Return to Time machine for the solar reading.</p>
        )}
      </section>
      <div className="sunSplit">
        <div ref={marker} className="sunRule" style={{ left: split + "%" }}>
          <b>‹ ›</b>
        </div>
        <input
          type="range"
          aria-label="Reveal historical daylight"
          aria-valuetext={split + "% historical daylight"}
          min="0"
          max="100"
          value={split}
          onInput={(e) => set(e.currentTarget.valueAsNumber)}
        />
        <div className="sunKey">
          <span>
            Then · {utc(time)}
            <b>{editionDate(time)}</b>
          </span>
          <span>
            {initial?.reference ? "Saved" : "Now"} · {utc(reference)}
            <b>{editionDate(reference)}</b>
          </span>
        </div>
      </div>
    </div>
  );
}
