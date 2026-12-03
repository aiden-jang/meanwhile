import { smokeCities } from "../../sources/observations/smokeRecord";
import type { ObservationFrame, ObservationView } from "./types";
import "./smoke-scan.css";

const scanClock = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/New_York",
  timeZoneName: "short",
});
const scanDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "America/New_York",
});

export function SmokeScanTime({ at }: { at: number }) {
  return (
    <span className="smoke-scan-time">
      <span>GOES-16 archive · {scanDate.format(at)}</span>
      <time dateTime={new Date(at).toISOString()}>{scanClock.format(at)}</time>
    </span>
  );
}

export function SmokeCityMark({
  view,
  opening,
}: {
  view: ObservationView | null;
  opening?: string | undefined;
}) {
  const cityId = view?.cameraKey?.startsWith("smoke:") ? view.cameraKey.slice(6) : opening;
  const city = smokeCities.find((place) => place.id !== "region" && place.id === cityId);
  if (!city) return null;
  return (
    <div className="recorded-anchors smoke-city-mark" aria-hidden="true">
      <span data-observation-anchor="" data-compact-anchor="" data-lon={city.lon} data-lat={city.lat}>
        <strong>{city.label}</strong>
        {view?.image && <small>{scanClock.format(view.frame.at)}</small>}
      </span>
    </div>
  );
}

export function SmokeScanStrip({ frames, index }: { frames: readonly ObservationFrame[]; index: number }) {
  return (
    <div className="smoke-scan-images" aria-hidden="true">
      {frames.map((frame, i) => (
        <img key={frame.at} src={frame.raster?.url} data-current={i === index || undefined} alt="" />
      ))}
    </div>
  );
}
