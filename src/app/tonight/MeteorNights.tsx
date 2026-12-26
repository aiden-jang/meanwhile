import { playbackRange } from "../observations/playbackRange";
import { PlaybackButton } from "../PlaybackButton";
import { StoryDock } from "../observations/StoryDock";
import { useEffect, useId, useLayoutEffect, useMemo, useState } from "react";
import { bearingLabel, type SkyCity, type SkyLook, type TonightView } from "../../geo/tonight";
import { meteorCalendar, meteorDate, nextMeteor } from "./meteorCalendar";
import { meteorNight, radiantLook, radiantGround, skyFrame } from "./meteorSky";

const MINUTE = 60_000;

export function MeteorNights({
  city,
  view,
  initialLook,
  initialPosition,
  earth,
  onEarth,
  onView,
}: {
  city: SkyCity;
  view: TonightView | null;
  earth: boolean;
  onEarth: () => void;
  initialLook: SkyLook | undefined;
  initialPosition?: import("./skyMoment").SkyPosition | undefined;
  onView: (view: TonightView) => void;
}): JSX.Element {
  const [shower, select] = useState(
    () =>
      meteorCalendar.find(({ day }) => day === initialPosition?.shower) ??
      nextMeteor(Date.now()) ??
      meteorCalendar[0],
  );
  const [following, setFollowing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const range = useId();
  const night = useMemo(() => meteorNight(city, shower), [city, shower]);
  const trail = useMemo(
    () =>
      Array.from({ length: 65 }, (_, i) =>
        radiantLook(city, shower, night.start + ((night.end - night.start) * i) / 64),
      ),
    [city, shower, night],
  );
  const restoredAt = initialPosition?.shower === shower.day ? initialPosition?.at : undefined;
  const preferred =
    restoredAt !== undefined && restoredAt >= night.start && restoredAt <= night.end
      ? restoredAt
      : (night.suggested ?? Math.round((night.start + night.end) / 120_000) * MINUTE);
  const at = view && view.at >= night.start && view.at <= night.end ? view.at : preferred;
  const radiant = radiantLook(city, shower, at);
  const clock = useMemo(
    () =>
      new Intl.DateTimeFormat("en", {
        timeZone: city.zone,
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      }),
    [city.zone],
  );
  const inWindow = night.windows.some((window) => at >= window.start && at <= window.end);
  const describe = (time: number) => clock.format(time);
  const span = night.end - night.start;

  useLayoutEffect(() => {
    onView(skyFrame(city, shower, preferred, trail, initialLook));
  }, [city, shower, preferred, trail, initialLook, onView]);

  useEffect(() => {
    if (!playing) return;
    let timer = 0;
    const start = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      timer = window.setTimeout(() => {
        const next = Math.min(night.end, at + 8 * MINUTE);
        onView(skyFrame(city, shower, next, trail, following ? undefined : view?.look));
        if (next >= night.end) setPlaying(false);
      }, 130);
    };
    start();
    const track = earth ? document.querySelector(".radiant-touch") : null;
    const takeControl = () => setPlaying(false);
    track?.addEventListener("pointerdown", takeControl);
    document.addEventListener("visibilitychange", start);
    return () => {
      window.clearTimeout(timer);
      track?.removeEventListener("pointerdown", takeControl);
      document.removeEventListener("visibilitychange", start);
    };
  }, [playing, earth, at, city, shower, night.end, trail, following, view?.look, onView]);

  const footprint = radiantGround(shower, at);
  return (
    <>
      {earth ? (
        <div className="radiant-reading">
          <span>{shower.name} radiant overhead</span>
          <strong>
            {Math.abs(footprint.lat).toFixed(1)}° {footprint.lat < 0 ? "S" : "N"} ·{" "}
            {Math.abs(footprint.lon).toFixed(1)}° {footprint.lon < 0 ? "W" : "E"}
          </strong>
          <p>Drag west along the line to advance the night.</p>
        </div>
      ) : (
        <label className="tonight-city">
          <span>Shower</span>
          <span className="meteor-shower-name" aria-hidden="true">
            {shower.name} <time dateTime={shower.day}>{meteorDate.format(Date.parse(shower.day))}</time>
          </span>
          <select
            value={shower.day}
            onChange={(event) => {
              setPlaying(false);
              const choice = meteorCalendar.find(({ day }) => day === event.currentTarget.value);
              if (choice) select(choice);
            }}
          >
            {meteorCalendar.map((choice) => (
              <option key={choice.day} value={choice.day}>
                {choice.name} · {meteorDate.format(Date.parse(choice.day))}
              </option>
            ))}
          </select>
        </label>
      )}
      {!earth && (
        <button
          className="sky-earth-entry meteor-earth-entry"
          id="meteor-earth-entry"
          type="button"
          onClick={() => {
            setPlaying(false);
            onEarth();
          }}
        >
          Trace the radiant over Earth
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M4 16 16 4M5 4h11v11" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      )}
      <StoryDock label="Meteor Nights playback">
        <div className="tonight-time">
          <div className="tonight-clock">
            <label htmlFor={range}>City local time</label>
            <time dateTime={new Date(at).toISOString()}>{describe(at)}</time>
          </div>
          <input
            className="scrub-slider tonight-scrub"
            id={range}
            type="range"
            {...playbackRange(Math.round((at - night.start) / MINUTE), Math.floor(span / MINUTE))}
            aria-valuetext={describe(at)}
            onChange={(event) => {
              setPlaying(false);
              onView(
                skyFrame(
                  city,
                  shower,
                  night.start + event.currentTarget.valueAsNumber * MINUTE,
                  trail,
                  following ? undefined : view?.look,
                ),
              );
            }}
          />
          <div className="meteor-window-track" aria-hidden="true">
            {night.windows.map((window) => (
              <span
                key={window.start}
                style={{
                  left: `${(100 * (window.start - night.start)) / span}%`,
                  width: `${(100 * (window.end - window.start)) / span}%`,
                }}
              />
            ))}
          </div>
          <div className="tonight-clock tonight-edges">
            <span>{describe(night.start)}</span>
            <span>{describe(night.end)}</span>
          </div>
        </div>
        <div className="story-dock-actions">
          <PlaybackButton
            playing={playing}
            ended={at >= night.end}
            onClick={() => {
              if (!playing && at >= night.end)
                onView(skyFrame(city, shower, night.start, trail, following ? undefined : view?.look));
              setPlaying(!playing);
            }}
          />
        </div>
      </StoryDock>
      {!earth && (
        <>
          <div className="observatory-actions meteor-actions">
            <button
              type="button"
              aria-pressed={following}
              onClick={() => {
                setFollowing(!following);
                if (!following) onView(skyFrame(city, shower, at, trail));
              }}
            >
              Follow the radiant
            </button>
            {night.suggested !== undefined && (
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  onView(skyFrame(city, shower, preferred, trail));
                }}
              >
                Jump to a dark window
              </button>
            )}
          </div>
          <p className="observation-note">
            {radiant.altitude > 0
              ? `Radiant ${Math.round(radiant.altitude)}° above the ${bearingLabel(radiant.azimuth)} horizon.`
              : "Radiant below the horizon."}{" "}
            {inWindow
              ? "Dark sky and Moon below the horizon."
              : night.windows.length
                ? "The lit sections mark dark, moon-free viewing windows."
                : "No dark, moon-free window with the radiant 10° or higher on this night."}
          </p>
          <p className="observation-note">
            The radiant is where the shower appears to come from. Look across the surrounding sky. Conditions
            are calculated for a level horizon and exclude clouds and light pollution.
          </p>
          <a
            className="observation-source"
            href="https://www.imo.net/calendar/"
            target="_blank"
            rel="noreferrer"
          >
            International Meteor Organization · 2026 and 2027 calendars
          </a>
        </>
      )}
    </>
  );
}
