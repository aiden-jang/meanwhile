import { useState, type ReactNode } from "react";
import { distanceKm } from "../../geo/sphere";
import type { CameraState } from "../../globe/controls";
import { useReadingArea } from "./useReadingArea";
import type { FeedStatus } from "../feedStatus";
import { hazardCount, type HazardGroup } from "../hazards";
import { HazardList, reportColumns } from "../HazardList";
import "./report-list.css";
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
  const [returned, setReturned] = useState<string | null>(null);
  const rows = groups
    .flatMap((group) => group.rows)
    .sort(
      (a, b) => distanceKm(area.lon, area.lat, a.lon, a.lat) - distanceKm(area.lon, area.lat, b.lon, b.lat),
    );
  const count = hazardCount(groups);
  const columns = reportColumns[layer];
  const column = archived && (layer === "volcanoes" || layer === "floods") ? "Record date" : columns.value;
  const source = archived || !enabled ? undefined : feeds.rows.find((row) => row.id === layer);
  const waiting = !count && (source?.state === "pending" || source?.state === "failed");
  const sourceState = (
    <ReportSourceState source={source} hasReports={groups.length > 0} retry={() => retryHazard(layer)} />
  );
  return (
    <>
      {reading}
      {open && sourceState}
      <section hidden={open} aria-label={mapLayerNames[layer] + " reports"} className="layer-reports">
        <header className="report-list-heading">
          <h3>
            {waiting ? (
              "Report availability"
            ) : (
              <>
                <strong>{count}</strong> {count === 1 ? columns.one : columns.many}
              </>
            )}
          </h3>
          {children}
        </header>
        {!open && sourceState}
        {recorded && (
          <RecordedReportAction
            report={recorded}
            returned={returned === "recorded"}
            onOpen={(report) => {
              setReturned("recorded");
              hold();
              onRecorded(report);
            }}
          />
        )}
        {groups.length ? (
          <HazardList
            rows={rows}
            column={column}
            returned={returned}
            onHazard={(id) => {
              setReturned(id);
              hold();
              onHazard(id);
            }}
          />
        ) : quietCyclones ? (
          <QuietCycloneLinks at={at} map={flat} showStatus={!recorded} />
        ) : null}
      </section>
    </>
  );
}
