import type { Aurora } from "../../sources/aurora";
import { layerTime } from "../layerTime";

export function AuroraSummary({ aurora, health }: { aurora: Aurora | null; health: string | null }) {
  return (
    <p className="layer-note">
      {aurora ? (
        <>
          {aurora.estimatedTime ? (
            "Forecast time not supplied by NOAA."
          ) : (
            <>
              Forecast valid for{" "}
              <time dateTime={new Date(aurora.forecastAt).toISOString()}>{layerTime(aurora.forecastAt)}</time>
              .
            </>
          )}{" "}
          Peak modeled probability: {aurora.peak}%. This is a forecast, not an observation of visible aurora.
        </>
      ) : (
        (health ?? "No forecast is available yet.")
      )}
    </p>
  );
}
