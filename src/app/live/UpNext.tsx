import { SolarTrace } from "./SolarTrace";
import { reportAnalytics } from "../../../analytics/browser";
import type { useLiveTour } from "./useLiveTour";
import { useMemo, useState } from "react";
import type { SkyCity } from "../../geo/tonight";
import type { View } from "./EarthView";
import { daylightChange } from "./replayWindow";
import type { LiveProps } from "./liveProps";

function UpNext({
  live,
  city,
  go,
  stops,
}: {
  live: LiveProps;
  city: SkyCity;
  go: (view: View) => void;
  stops: () => void;
}) {
  const now = live.app.discoveries.now;
  const light = useMemo(() => daylightChange(city, now), [now, city]);
  const next = light.displayAt
    ? light.event +
      " at " +
      new Date(light.displayAt).toLocaleTimeString("en-US", {
        timeZone: city.zone,
        hour: "numeric",
        minute: "2-digit",
      })
    : "Local sky";
  const daytime = light.event === "Sunset" && light.at - now > 4 * 3600000;
  const quake = daytime && !live.snapshot.archive && live.moment.snapshot.kind === "quake";
  const today = daytime && !quake;
  return (
    <div className="cue">
      <div className="cueHeader">
        <span>Up next in {city.name}</span>
        <button onClick={stops}>
          Tour stops <span aria-hidden="true">→</span>
        </button>
      </div>
      <button
        className="prompt"
        onClick={() => {
          reportAnalytics({ name: "suggestion_opened" });
          return quake ? go("replay") : today ? live.openToday() : go({ page: "tonight", city: city.name });
        }}
      >
        <SolarTrace city={city} now={now} />
        <span>
          <strong>{quake ? "Earth in motion" : today ? "Today’s recap" : "Tonight’s sky"}</strong>
          <small>{next}</small>
        </span>
        <em aria-hidden="true">↗</em>
      </button>
    </div>
  );
}

export function TourChoices({
  live,
  city,
  go,
  tour,
}: {
  live: LiveProps;
  city: SkyCity;
  go: (view: View) => void;
  tour: ReturnType<typeof useLiveTour>;
}) {
  const [stops, showStops] = useState(false);
  const { mode, index } = tour,
    { shared, moment } = live;
  const suggest = mode === "idle" && !shared && !stops,
    finished = mode === "finished";
  return (
    <>
      {suggest && <UpNext live={live} city={city} go={go} stops={() => showStops(true)} />}
      <div className="live-places" hidden={finished || suggest} ref={tour.meter}>
        <p>
          At the same moment{" "}
          {mode === "idle" && !shared && (
            <button className="cueBack" onClick={() => showStops(false)}>
              ← Up next
            </button>
          )}
        </p>
        <div>
          {moment.stops.map((s, i) => (
            <button type="button" key={i} aria-current={i === index} onClick={() => tour.go(i)}>
              <small>{s.clock}</small>
              <strong>{s.name}</strong>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
