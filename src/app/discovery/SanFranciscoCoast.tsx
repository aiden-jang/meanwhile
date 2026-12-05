import { useStoryNavigation } from "../journeys/StoryNavigation";
import { rainArchiveId, rainArchiveStart, rainArchiveTimes } from "../observations/rainCoastRecord";
import { layerTime } from "../layerTime";
import strip from "../../sources/observations/rain-coast/transect.png";
import "./san-francisco-coast.css";

export const sanFrancisco = { name: "San Francisco", lon: -122.4194, lat: 37.7749 };
export const coastReplayTrigger = "coast-rain-replay";
export const coastWeatherTrigger = "coast-weather-now";

export function SanFranciscoCoast({
  close,
  backLabel,
  radarAt,
}: {
  close?: (() => void) | undefined;
  backLabel?: string | undefined;
  radarAt?: number | undefined;
}) {
  const nav = useStoryNavigation();
  if (!nav) return null;
  return (
    <section className="sf-coast" aria-label="San Francisco coast">
      <header>
        <h2 id="place-title" tabIndex={-1}>
          San Francisco
        </h2>
        {close && (
          <button type="button" className="sf-coast-back" onClick={close}>
            {backLabel ?? "Back"}
          </button>
        )}
      </header>
      <p className="sf-coast-location">
        Pacific coast <span>37.77° N · 122.42° W</span>
      </p>
      <button
        type="button"
        id={coastWeatherTrigger}
        className="sf-weather"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          nav.openRadar(undefined, nav.previewMap, coastWeatherTrigger);
        }}
      >
        <span>
          <strong>Weather now</strong>
          <small>{radarAt === undefined ? "Open current radar" : "Radar · " + layerTime(radarAt)}</small>
        </span>
        <span aria-hidden="true">↗</span>
      </button>
      <button
        type="button"
        id={coastReplayTrigger}
        className="sf-replay"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          const moment = { id: "rain", choice: rainArchiveId, at: rainArchiveStart, map: nav.previewMap };
          nav.resume({ id: "rain", seen: Date.now(), position: { moment } }, coastReplayTrigger, false, {
            map: nav.previewMap,
          });
        }}
      >
        <span className="sf-scan-field" aria-hidden="true">
          <img src={strip} width="128" height="46" alt="" />
          <i />
        </span>
        <span className="sf-replay-copy">
          <strong>Replay the January 2023 storm</strong>
          <small>5 Jan · {rainArchiveTimes.length} satellite scans</small>
        </span>
        <span aria-hidden="true">→</span>
      </button>
    </section>
  );
}
