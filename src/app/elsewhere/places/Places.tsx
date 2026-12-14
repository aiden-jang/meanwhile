import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { coverStyle } from "../../film/Artwork";
import { stored } from "../../stored";
import { useStoredNumber } from "../../useStored";
import { useVisitLibrary } from "../../visitor/useVisitLibrary";
import { CityArt } from "../city/CityArt";
import { places, localTime, placeDetails, validPins, recapMoments, type Moment } from "./localTime";
import "./places.css";

type Props = { phone: boolean; paused: boolean; recap: boolean };

function Illustration({ art, hour }: Pick<Moment, "art" | "hour">) {
  return art === "ny" || art === "tokyo" ? (
    <CityArt city={art} hour={hour} />
  ) : (
    <span className="places-plate" style={coverStyle(art)} />
  );
}

function Bookmark({ saved }: { saved: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill={saved ? "currentColor" : "none"}
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="1.7"
    >
      <path d="M6 3h12v18l-6-4-6 4Z" />
    </svg>
  );
}

function Backdrop({ art, hour }: Pick<Moment, "art" | "hour">) {
  return (
    <div className="places-art" aria-hidden="true">
      <Illustration art={art} hour={hour} />
    </div>
  );
}

function useMinute(paused: boolean) {
  const [time, setTime] = useState(Date.now);
  useEffect(() => {
    if (paused) return;
    let timer: number;
    function refresh() {
      clearTimeout(timer);
      if (document.hidden) return;
      const now = Date.now();
      setTime(now);
      timer = window.setTimeout(refresh, 60_000 - (now % 60_000));
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [paused]);
  return time;
}

let temporaryPins: number | undefined;

export function Places({ phone, paused, recap }: Props) {
  const [pins, save] = useStoredNumber("earthPlaces", 0, (value) => temporaryPins ?? validPins(value));
  const [city, select] = useState(() => places.find((place) => place.bit & pins) ?? places[0]);
  const now = useMinute(paused || recap);
  if (recap) return <Recap pins={pins} phone={phone} />;
  const clocks = places.map((place) => ({ place, ...localTime(place, now) }));
  const selected = clocks.find(({ place }) => place === city)!;
  const saved = Boolean(city.bit & pins);
  const { coordinates, caption } = placeDetails(city, now);
  return (
    <section
      className="places-scene"
      aria-label="My Earth"
      style={{ "--places-ink": city.color } as CSSProperties}
    >
      <Backdrop art={city.art} hour={selected.hour} />
      <div className="places-copy">
        <div className="places-label">
          {selected.time} {selected.zone} &nbsp; / &nbsp; {selected.date}
        </div>
        <h2>{city.name}</h2>
        <p>{caption}</p>
        <div className="places-geo">{coordinates}</div>
        <button
          className="places-save"
          type="button"
          aria-pressed={saved}
          onClick={() => {
            const next = pins ^ city.bit;
            save(next);
            temporaryPins = stored("earthPlaces") === String(next) ? undefined : next;
          }}
        >
          <Bookmark saved={saved} />
          {saved ? "Saved to My Earth" : "Save to My Earth"}
        </button>
        {temporaryPins !== undefined && (
          <small className="places-notice" role="status">
            Changes last until this tab reloads.
          </small>
        )}
      </div>
      <div className="places-list">
        {clocks.map(({ place, hour, time, zone }) => (
          <button
            key={place.art}
            className="places-choice"
            type="button"
            aria-pressed={city === place}
            onClick={() => select(place)}
          >
            <span className="places-preview" aria-hidden="true">
              <Illustration art={place.art} hour={hour} />
            </span>
            <span>
              {place.name}
              <small>
                {time} {zone}
              </small>
            </span>
            <span className="places-pin">
              <Bookmark saved={Boolean(pins & place.bit)} />
              {!!(pins & place.bit) && <span className="sr-only">Saved</span>}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Recap({ pins, phone }: { pins: number; phone: boolean }) {
  const { recent } = useVisitLibrary();
  const [now] = useState(Date.now);
  const last = Math.max(0, ...recent.map(({ seen }) => (seen < now ? seen : 0)));
  const moments = useMemo(() => recapMoments(last, now, pins), [last, now, pins]);
  const [position, select] = useState(0);
  const index = position % moments.length;
  const current = moments[index];
  return (
    <section
      className="places-scene places-recap"
      aria-label="Since you left"
      style={{ "--places-ink": current.color } as CSSProperties}
    >
      <Backdrop art={current.art} hour={current.hour} />
      <div className="places-copy">
        <div aria-live="polite" aria-atomic="true">
          <div className="places-label">{current.label}</div>
          <h2>{current.headline}</h2>
          <p>{current.caption}</p>
        </div>
        {moments.length > 1 && (
          <div className="places-controls">
            {[-1, 1].map((step) => (
              <button
                key={step}
                type="button"
                aria-label={step < 0 ? "Previous moment" : "Next moment"}
                onClick={() => select((index + step + moments.length) % moments.length)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="24"
                  height="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  aria-hidden="true"
                >
                  <path d={step < 0 ? "M20 12H4m7-7-7 7 7 7" : "M4 12h16m-7-7 7 7-7 7"} />
                </svg>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="places-storyline">
        {moments.map(({ event, time, city }, i) => (
          <button key={i} type="button" onClick={() => select(i)} aria-pressed={index === i}>
            <small>
              0{i + 1} &nbsp; / &nbsp; {time}
            </small>
            <span>
              {event}
              <span className={phone && moments.length > 1 ? "sr-only" : undefined}> · {city}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
