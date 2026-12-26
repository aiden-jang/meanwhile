import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { loadStars } from "../../geo/stars";
import { nightTrail } from "../../geo/nightTrail";
import type { Aurora } from "../../sources/aurora";
import type { PassageCamera } from "../tonga/passageSurface";
import { skyCities } from "../tonight/cities";
import type { SkyCityPreference } from "../tonight/SkyCityPicker";
import { Wordmark } from "../Wordmark";
import { evening, skyReading } from "./evening";
import { flight, useReducedMotion } from "./useLiveTour";
import { SkyActions } from "./SkyActions";
import type { watchSky } from "./paintSky";
import "./local-sky.css";

interface Props {
  menu?: boolean;
  preference: SkyCityPreference;
  forecast: Aurora | null;
  world: PassageCamera | null;
}
export function LocalSky({ preference, forecast, world, menu = false }: Props) {
  const [opened, setOpened] = useState<{ at: number; city: SkyCityPreference["city"] } | null>(null);
  const entry = useRef<HTMLButtonElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const reduced = useReducedMotion();
  const close = () => modal.current?.close();
  useLayoutEffect(() => {
    if (opened === null) return;
    const dialog = modal.current!;
    dialog.showModal();
    if (!world || reduced) return;
    const camera = world;
    const from = camera.controls.state();
    const move = flight(from, opened.city.lon, opened.city.lat);
    let id = 0,
      last = performance.now();
    function step(time: number) {
      const { pose, done } = move(Math.max(0, time - last) * 1.35);
      last = time;
      const t = Math.min(1, (time - start) / 1250);
      camera.controls.setView({ ...pose, zoom: pose.zoom + 1.8 * t * t });
      camera.wake();
      if (!done) id = requestAnimationFrame(step);
    }
    const start = last;
    id = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(id);
      world.controls.setView(from);
      world.wake();
    };
  }, [opened, reduced, world]);
  return (
    <>
      <button
        type="button"
        ref={entry}
        aria-haspopup="dialog"
        className={menu ? "live-line" : "sky-next"}
        onClick={() => setOpened({ at: Date.now(), city: preference.city })}
      >
        {!menu && (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 16A8.6 8.6 0 0 1 9 5a8.6 8.6 0 1 0 10 11ZM18 3v6m-3-3h6" />
          </svg>
        )}
        Tonight in {preference.name}
        {menu ? (
          <em aria-hidden="true">↗</em>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12h16m-7-7 7 7-7 7" />
          </svg>
        )}
      </button>
      {opened !== null &&
        createPortal(
          <dialog
            className="local-sky"
            aria-label="Tonight near you"
            ref={modal}
            data-fly={world && !reduced ? "yes" : "no"}
            onClose={() => {
              setOpened(null);
              entry.current?.focus({ preventScroll: true });
            }}
          >
            <Night menu={menu} preference={preference} forecast={forecast} opened={opened.at} close={close} />
          </dialog>,
          document.body,
        )}
    </>
  );
}
function Night({
  menu,
  preference,
  forecast,
  opened,
  close,
}: Omit<Props, "world"> & { opened: number; close: () => void }) {
  const { city } = preference;
  const night = useMemo(() => evening(city, opened), [city, opened]);
  const { start, end, clock, rise } = night;
  const [cursor, setTime] = useState<number | null>(null);
  const when = cursor ?? night.initial;
  const [object, choose] = useState("");
  const reading = useMemo(
    () => skyReading(night, when, object, forecast, Date.now()),
    [night, when, object, forecast],
  );
  const { sights, target, title, copy } = reading;
  const trail = useMemo(
    () => (target.kind === "body" ? nightTrail(city, target.name, start, end) : []),
    [city, start, end, target.name, target.kind],
  );
  const art = useRef<HTMLCanvasElement>(null);
  const [unavailable, fail] = useState(false);
  const view = useRef({ city, when, reading, trail });
  const painter = useRef<ReturnType<typeof watchSky>>();
  useLayoutEffect(() => {
    view.current = { city, when, reading, trail };
    painter.current?.draw();
  }, [city, when, reading, trail]);
  useLayoutEffect(() => {
    const node = art.current!;
    let stopped = false;
    Promise.all([import("./paintSky"), loadStars()])
      .then(([{ watchSky }, stars]) => {
        if (!stopped) painter.current = watchSky(node, stars, () => view.current);
      })
      .catch(() => {
        if (!stopped) fail(true);
      });
    return () => {
      stopped = true;
      painter.current?.dispose();
      painter.current = undefined;
    };
  }, []);
  return (
    <section className="live-opening night">
      <canvas ref={art} aria-hidden="true" />
      {unavailable && (
        <p role="status" className="sky-failed">
          Sky illustration unavailable. Local times are still available.
        </p>
      )}
      <header className="live-head">
        <Wordmark onHome={close} />
        <nav>
          <button type="button" className="back" onClick={close}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 12H4m7-7-7 7" />
            </svg>
            {menu ? "Back to menu" : "Earth today"}
          </button>
        </nav>
      </header>
      <div className="sky-copy">
        <div className="sky-date">
          <i />
          Tonight <span>·</span>{" "}
          {new Date(when).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: city.zone,
          })}
        </div>
        <h2 data-long={city.name.length > 9 ? "yes" : "no"}>
          <label>
            <span>{city.name}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="m4 8 8 8 8-8" />
            </svg>
            <select
              aria-label="Change city"
              value={city.name}
              onChange={(e) => {
                const name = e.currentTarget.value;
                choose("");
                setTime(null);
                preference.select(name);
              }}
            >
              {skyCities.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
          </label>
        </h2>
        <div className="sky-caption" aria-live="polite">
          <h3>{title}</h3>
          <p>{copy}</p>
        </div>
        <div className="sky-sights">
          {sights.map((s) => (
            <button
              key={s.name}
              type="button"
              aria-pressed={s.name === target.name}
              onClick={() => choose(s.name)}
            >
              {s.name}
            </button>
          ))}
        </div>
        <SkyActions night={night} when={when} reading={reading} />
      </div>
      <div className="sky-rail">
        <div className="sky-readout">
          <span>{rise ? "Moonrise " + clock(rise) : "Local time"}</span>
          <strong>{clock(when)}</strong>
        </div>
        <div
          className="sky-timeline"
          style={{ "--sky-position": (100 * (when - start)) / (end - start) + "%" } as CSSProperties}
        >
          <i />
          <input
            type="range"
            aria-label="Local time"
            aria-valuetext={clock(when)}
            min={0}
            max={(end - start) / 60000}
            step="1"
            value={(when - start) / 60000}
            onInput={(e) => {
              // Reserve the next paint before another input arrives. The layout effect supplies its latest sky.
              painter.current?.draw();
              setTime(start + e.currentTarget.valueAsNumber * 60000);
            }}
          />
        </div>
        <div className="sky-ends">
          <button type="button" onClick={() => setTime(start)}>
            {night.sunset ? "Sunset" : "Start"} <b>{clock(start)}</b>
          </button>
          <button type="button" onClick={() => setTime(end)}>
            {night.sunrise ? "Sunrise" : "End"} <b>{clock(end)}</b>
          </button>
        </div>
      </div>
    </section>
  );
}
