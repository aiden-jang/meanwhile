import { useMemo } from "react";
import { nearbyFlashes } from "./lightningNearby";
import type { ObservationFrame } from "./types";
import "./wind-location.css";

export function LightningLocation({
  point,
  frame,
}: {
  point: { lon: number; lat: number };
  frame: ObservationFrame;
}) {
  const local = useMemo(() => nearbyFlashes(point, frame), [point, frame]);
  return (
    <div
      className="recorded-anchors wind-location"
      data-lightning-location=""
      aria-label="Local lightning detections"
    >
      <span
        data-observation-anchor=""
        data-compact-anchor=""
        data-lon={local.nearest.lon}
        data-lat={local.nearest.lat}
      >
        <strong>
          {local.count === 0
            ? "No nearby detections"
            : local.count === 1
              ? "1 plotted flash"
              : `${local.count} plotted flashes`}
        </strong>
        <small>Within 160 km · {new Date(frame.at).toISOString().slice(11, 19)} UTC</small>
      </span>
    </div>
  );
}
