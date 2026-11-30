import { type ReactNode } from "react";
import { distanceKm } from "../../geo/sphere";
import type { CameraState } from "../../globe/controls";
import { useReadingArea } from "./useReadingArea";
import type { FeedStatus } from "../feedStatus";
import type { HazardGroup } from "../hazards";
import { HazardList } from "../HazardList";
import { mapLayerNames } from "../layerVisibility";
import { RecordedReportAction } from "./RecordedReportAction";
import type { RecordedSubject } from "./recordedReports";
import { ReportSourceState } from "./ReportSourceState";
import { QuietCycloneLinks } from "../storm/StormLinks";

type ReportLayer = "cyclones" | "fires" | "floods" | "volcanoes";
export function ReportedLayer({
  layer,
  groups,
  feeds,
  archived,
  enabled,
  at,
  flat,
  quietCyclones,
  markId,
  onHazard,
  retryHazard,
  reading,
  readCamera,
  children,
  recorded,
  onRecorded,
}: {
  layer: ReportLayer;
  groups: HazardGroup[];
  feeds: FeedStatus;
  archived: boolean;
  enabled: boolean;
  at: number | undefined;
  flat: boolean;
  quietCyclones: boolean;
  markId: string | null;
  onHazard: (id: string) => void;
  retryHazard: (layer: ReportLayer) => void;
  children: ReactNode;
  reading?: ReactNode;
  recorded: RecordedSubject | null;
  onRecorded: (report: RecordedSubject) => void;
  readCamera: () => CameraState;
}) {
  const open = !!reading;
  const { area, hold } = useReadingArea(readCamera, !!markId);
  const ranked = groups.map((group) => ({
    ...group,
    rows: [...group.rows].sort(
      (a, b) => distanceKm(area.lon, area.lat, a.lon, a.lat) - distanceKm(area.lon, area.lat, b.lon, b.lat),
    ),
  }));
  const source = archived || !enabled ? undefined : feeds.rows.find((row) => row.id === layer);
  const sourceState = (
    <ReportSourceState source={source} hasReports={groups.length > 0} retry={() => retryHazard(layer)} />
  );
  return (
    <>
      {reading}
      {open && sourceState}
      <section hidden={open} aria-label={mapLayerNames[layer] + " reports"} className="layer-reports">
        {children}
        {!recorded && <p>This time window also applies to earthquake reports.</p>}
        {!open && sourceState}
        {recorded && <RecordedReportAction report={recorded} onOpen={onRecorded} />}
        {groups.length ? (
          <HazardList
            hazards={ranked}
            markId={markId}
            onHazard={(id) => {
              hold();
              onHazard(id);
            }}
            inline
          />
        ) : quietCyclones ? (
          <QuietCycloneLinks at={at} map={flat} showStatus={!recorded} />
        ) : null}
      </section>
    </>
  );
}
