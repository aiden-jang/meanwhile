import { SaveVisit } from "../visitor/VisitShelf";
import { ScanMeasurements } from "./ScanMeasurements";
import { rainArchiveId } from "./rainCoastRecord";
import type { ObservationFrame } from "./types";

export function CoastScanReading({ frame, map }: { frame: ObservationFrame; map: boolean }) {
  return (
    <div className="rain-kept-scan">
      <ScanMeasurements frame={frame} localLightning={false} wave={false} />
      <SaveVisit
        scan={{
          id: "rain",
          seen: frame.at,
          position: { moment: { id: "rain", choice: rainArchiveId, at: frame.at, map } },
        }}
      />
    </div>
  );
}
