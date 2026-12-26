import type { ReactNode } from "react";
import { currentRadarRegion, globalRadarRegions, radarRegions } from "./radarCamera";

export function RadarReading({
  layer,
  place,
  regionId,
  setRegionId,
  global,
  initialPose,
  problem,
  statusMessage,
}: {
  layer: boolean;
  place: string;
  regionId: string;
  setRegionId: (id: string) => void;
  global: boolean;
  initialPose: boolean;
  problem: boolean;
  statusMessage: ReactNode;
}) {
  return (
    <div className="radar-reading">
      {!layer && (
        <div className="radar-place" data-region-picker={global || undefined}>
          {global && <span>Region</span>}
          <h3>{place}</h3>
          <label>
            <span className="sr-only">Radar region</span>
            <select value={regionId} onChange={(event) => setRegionId(event.currentTarget.value)}>
              {global && initialPose && <option value={currentRadarRegion}>Current view</option>}
              {!global && <option value="auto">Auto focus</option>}
              {!global && <option value="national">United States</option>}
              {(global ? globalRadarRegions : radarRegions).map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {!layer && !problem && (
        <p role="status" aria-label="Radar status">
          {statusMessage}
        </p>
      )}
    </div>
  );
}

export function StormRadarCoverage({
  coverage,
  problem,
}: {
  coverage: boolean | undefined;
  problem: boolean;
}) {
  return (
    <>
      {coverage === false && (
        <p className="radar-coverage" role="status">
          <strong>No radar coverage here.</strong> The reported track is still available.
        </p>
      )}
      {coverage === undefined && !problem && (
        <p className="radar-coverage" role="status">
          Checking radar coverage…
        </p>
      )}
    </>
  );
}
