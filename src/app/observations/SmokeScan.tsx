import { smokeCities } from "../../sources/observations/smokeRecord";
import type { ObservationFrame, ObservationView } from "./types";
import "./smoke-scan.css";

export function SmokeCityMark({ view }: { view: ObservationView | null }) {
  const city = smokeCities.find((place) => place.id !== "region" && view?.cameraKey === "smoke:" + place.id);
  if (!city || !view?.image) return null;
  const local = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
    timeZoneName: "short",
  }).format(view.frame.at);
  return (
    <div className="recorded-anchors smoke-city-mark" aria-hidden="true">
      <span data-observation-anchor="" data-compact-anchor="" data-lon={city.lon} data-lat={city.lat}>
        <strong>{city.label}</strong>
        <small>{local}</small>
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
