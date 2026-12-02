import type { ObservationFrame } from "./types";

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" });

export function ScanMeasurements({
  frame,
  localLightning,
  wave,
}: {
  frame: ObservationFrame;
  localLightning: boolean;
  wave: boolean;
}) {
  return (
    <>
      {frame.measurements?.length ? (
        <dl className="observation-values">
          {frame.measurements.map(({ label, value }) => (
            <div key={label}>
              <dt>{localLightning && label === "Satellite detections" ? "Across GOES-East" : label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {wave && frame.modeledArrival?.sampleAt !== undefined && (
        <p className="coast-buoy-time">
          Buoy sample ·{" "}
          <time dateTime={new Date(frame.modeledArrival.sampleAt).toISOString()}>
            {clock.format(frame.modeledArrival.sampleAt)} UTC
          </time>
        </p>
      )}
      {frame.details && (
        <details className="observation-details">
          <summary>{frame.details.title}</summary>
          <dl className="observation-values">
            {frame.details.rows.map(({ label, value }, key) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </>
  );
}
