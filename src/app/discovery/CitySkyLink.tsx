import { useMemo } from "react";
import { currentNight } from "../../geo/nightWindow";
import { nightTrail } from "../../geo/nightTrail";
import { aimAt, bearingLabel, skyBodies, type SkyCity, type SkyLook } from "../../geo/tonight";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { cityNightOpening } from "../tonight/nightfall";
import "./city-sky-link.css";

function projected(look: SkyLook, bearing: number) {
  const az = ((look.azimuth - bearing) * Math.PI) / 180;
  const alt = (look.altitude * Math.PI) / 180;
  return {
    x: 45 + 40 * Math.cos(alt) * Math.sin(az),
    y: 53 - 44 * Math.sin(alt),
    visible: look.altitude >= 0 && Math.cos(az) >= 0,
  };
}

export function CitySkyLink({ city, now }: { city: SkyCity; now: number }) {
  const navigation = useStoryNavigation();
  const minute = Math.floor(now / 60_000) * 60_000;
  const reading = useMemo(() => {
    const position = cityNightOpening(city, minute);
    const body = skyBodies(city, position.at).find((body) => body.name === position.target);
    const time = new Intl.DateTimeFormat("en", {
      timeZone: city.zone,
      hour: "numeric",
      minute: "2-digit",
    }).format(position.at);
    if (!body || !position.nightStart) return { position, time };
    const { end } = currentNight(city, position.nightStart).night;
    const points = nightTrail(city, body.name, position.nightStart, end).map((p) =>
      projected(p, body.azimuth),
    );
    const path = points
      .map((p, i) =>
        p.visible ? `${i && points[i - 1]!.visible ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}` : "",
      )
      .join(" ");
    return {
      position: { ...position, look: aimAt(body), trail: true, following: false },
      body,
      time,
      path,
      mark: projected(body, body.azimuth),
    };
  }, [city, minute]);
  if (!navigation) return null;
  const { position, body, time, path, mark } = reading;
  return (
    <button
      type="button"
      id="place-open-sky"
      className="city-sky-link"
      data-sky-at={position.at}
      data-sky-body={body?.name}
      disabled={!!navigation.unavailable("sky")}
      onClick={() => navigation.openSkyAt(position, "place-open-sky")}
    >
      <svg viewBox="0 0 90 60" aria-hidden="true">
        <path d="M5 53H85M45 50V56" className="sky-horizon" />
        {path && <path d={path} className="sky-trajectory" />}
        {mark && (
          <g transform={`translate(${mark.x} ${mark.y})`}>
            <circle r="5.1" className="sky-bead-halo" />
            <circle r="2" className="sky-bead" />
          </g>
        )}
      </svg>
      <span className="city-sky-copy">
        <strong>{body ? `Trace ${body.name === "Moon" ? "the Moon" : body.name}` : "Look up"}</strong>
        <span>
          {body ? `${Math.round(body.altitude)}° up · ${bearingLabel(body.azimuth)}` : "Local horizon"} ·{" "}
          <time dateTime={new Date(position.at).toISOString()}>{time}</time>
        </span>
      </span>
      <span className="city-sky-arrow" aria-hidden="true">
        ↗
      </span>
    </button>
  );
}
