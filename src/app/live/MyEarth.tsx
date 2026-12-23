import { DailyBrief } from "./DailyBrief";
import { useEffect, useMemo, useState } from "react";
import { skyCities } from "../tonight/cities";
import type { useEarthPins } from "../elsewhere/places/useEarthPins";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { useStoredNumber } from "../useStored";
import { sunElevation } from "../../geo/sun";
import { Shot } from "./LiveCard";
import { cityStory, localClock } from "./briefing";
import { reportAnalytics } from "../../../analytics/browser";
import { day, daylightChange, nearby } from "./replayWindow";
import { EarthPin, Sheet } from "./EarthControls";
import { type EarthProps } from "./EarthView";
import { editionDate, utc } from "./moment";
import { Studio } from "./Studio";
import { evening, skyReading } from "./evening";

let countedReturn = false;
export function MyEarth({ live, go, pins }: EarthProps & { pins: ReturnType<typeof useEarthPins> }) {
  const { app, snapshot, store } = live;
  const { favorites, toggle, selected, temporary } = pins;
  const nav = useStoryNavigation();
  const now = app.discoveries.now;
  const [city, pick] = useState(() => favorites[0] ?? app.views.skyCity.city);
  const [panel, show] = useState<"detail" | "sky" | null>(null);
  const [last, save] = useStoredNumber("earth-last", 0);
  const [previous] = useState(() =>
    Math.max(
      0,
      ...(nav?.library.recent ?? []).map((v) => (v.seen < now ? v.seen : 0)),
      last < now ? last : 0,
    ),
  );
  const from = Math.max(previous, now - day);
  const nearbyReports = useMemo(
    () => (snapshot.archive ? [] : nearby(store, city, from, now)),
    [store, snapshot, city, from, now],
  );
  const change = useMemo(() => daylightChange(city, now), [city, now]);
  const latest = nearbyReports[0];
  const story = useMemo(
    () => cityStory(city, previous, now, latest, change),
    [city, previous, now, latest, change],
  );
  const [returning] = useState(() => last > 0 && now - last >= 30 * 60000);
  useEffect(() => {
    if (!countedReturn && returning) {
      countedReturn = true;
      reportAnalytics({ name: "briefing_returned" });
    }
  }, [returning]);
  function favorite() {
    const removing = selected(city.name);
    toggle(city.name);
    reportAnalytics({ name: removing ? "favorite_removed" : "favorite_added" });
  }
  const night = useMemo(() => evening(city, now), [city, now]);
  const places = [
    ...new Set([
      ...favorites,
      city,
      ...skyCities.filter((c) => ["New York", "Seoul", "Tokyo"].includes(c.name)),
    ]),
  ].slice(0, Math.max(3, favorites.length + (selected(city.name) ? 0 : 1)));

  const open = () => {
    save(now);
    reportAnalytics({ name: "local_report_opened" });
    show("detail");
  };
  const close = () => show(null);
  const height = Math.round(sunElevation(city.lon, city.lat, now));
  const old = Math.round(sunElevation(city.lon, city.lat, previous || now));
  const partial =
    !!snapshot.archive ||
    store.size() >= store.capacity ||
    (["usgs", "emsc"] as const).some(
      (k) =>
        snapshot.statuses[k].kind !== "live" ||
        (snapshot.covered[k] ?? Infinity) > from ||
        snapshot.seedFailed[k],
    );
  return (
    <>
      <EarthPin live={live} aim={city} at={now} label={localClock(city, now)} open={open} />
      <div className="live-feature">
        <div className="live-when">
          Daily briefing{" "}
          <span>
            {new Date(now).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              timeZone: city.zone,
            })}{" "}
            · {localClock(city, now)}
          </span>
        </div>
        <div className="cityHeading">
          <h2 data-length={city.name.length > 10 ? "long" : "short"}>{city.name}.</h2>
          <button
            type="button"
            className="pinCity"
            aria-label={"Favorite " + city.name}
            aria-pressed={selected(city.name)}
            title={selected(city.name) ? "Remove from favorites" : "Add to favorites"}
            onClick={favorite}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2l3.1 6.5 7.1 1-5.1 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5.1-5 7.1-1Z" />
            </svg>
          </button>
        </div>
        {temporary && !panel && <small role="status">Changes last until this tab reloads.</small>}
        <p>{story}</p>
        <DailyBrief
          live={live}
          city={city}
          places={places}
          pick={pick}
          previous={previous}
          partial={partial}
          selected={selected}
        />
        <div className="live-actions">
          <button className="live-take" onClick={open}>
            {previous ? "Since you left" : "Local update"} ↗
          </button>
          <button onClick={() => go("replay")}>Play 24 hours →</button>
        </div>
      </div>
      <footer>
        <button onClick={() => go({ page: "tonight", city: city.name })}>Seven nights ↗</button>
        <button onClick={() => go({ page: "pair", city: city.name })}>Compare cities</button>
        <button onClick={() => show("sky")}>Share sky ↗</button>
      </footer>
      {panel === "detail" && (
        <Sheet title={city.name} close={close}>
          <small className="live-kicker">
            {previous ? "Since " + editionDate(previous) + " · " + utc(previous) : "Local update"}
          </small>
          <h2>{city.name}.</h2>
          <p>
            The Sun is {Math.abs(height)}° {height >= 0 ? "above" : "below"} the horizon
            {previous && old !== height
              ? ", " +
                Math.abs(height - old) +
                "° " +
                (height > old ? "higher" : "lower") +
                " than on your last visit"
              : ""}
            .
          </p>
          {change.displayAt && (
            <Shot
              id="earth-light"
              art="sun"
              title={night.clock(change.displayAt)}
              detail={change.event + " · Local time"}
              show={() => show("sky")}
            />
          )}
          <Shot
            id="earth-weather"
            art="radar"
            title="Radar and wind"
            detail="RainViewer · NOAA GFS forecast"
            show={() => {
              close();
              app.explorePaths.cityWeather(city, now);
            }}
          />
          <h3>Earthquakes within 300 km</h3>
          <small>
            USGS and EMSC · Since {editionDate(from)} · {utc(from)}
          </small>
          {nearbyReports.map((r) => (
            <p key={r.key}>
              {r.title} · {r.source} · {r.value} · {utc(r.at!)}
              <br />
              {r.detail}
            </p>
          ))}
          {partial ? (
            <p>Coverage is incomplete. Some reports may be missing.</p>
          ) : (
            !nearbyReports.length && <p>No nearby reports in this window.</p>
          )}
          <button className="live-take" onClick={favorite}>
            {selected(city.name) ? "★ Remove from favorites" : "☆ Add to favorites"}
          </button>
          {temporary && <p role="status">Changes last until this tab reloads.</p>}
        </Sheet>
      )}
      {panel === "sky" && (
        <Sheet title="Share sky" close={close} studio>
          <Studio
            sky={{
              night,
              when: night.initial,
              reading: skyReading(night, night.initial, "Moon", app.aurora.localForecast, now),
            }}
          />
        </Sheet>
      )}
    </>
  );
}
