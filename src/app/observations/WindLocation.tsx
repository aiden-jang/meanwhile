import { windAt, windBearing } from "../../geo/windGrid";
import type { ObservationFrame } from "./types";
import "./wind-location.css";

export function WindLocation({
  point,
  frame,
}: {
  point: { lon: number; lat: number };
  frame: ObservationFrame;
}) {
  const sample = frame.windGrid && windAt(frame.windGrid, point.lon, point.lat);
  if (!sample) return null;
  const reading =
    sample.speed < 0.5
      ? "Below 0.5 m/s"
      : sample.speed.toFixed(1) + " m/s toward " + windBearing(sample.east, sample.north);
  return (
    <div className="recorded-anchors wind-location" aria-label="Wind at the selected location">
      <span data-observation-anchor="" data-compact-anchor="" data-lon={point.lon} data-lat={point.lat}>
        <strong>{reading}</strong>
        <small>GFS forecast · {new Date(frame.at).toISOString().slice(11, 16)} UTC</small>
      </span>
    </div>
  );
}
