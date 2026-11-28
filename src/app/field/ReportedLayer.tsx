import { useLayoutEffect, useRef, type ReactNode } from "react";
import { distanceKm } from "../../geo/sphere";
import type { CameraState } from "../../globe/controls";
import { useReadingArea } from "./useReadingArea";
import type { FeedStatus } from "../feedStatus";
import type { HazardGroup } from "../hazards";
import { HazardList } from "../HazardList";
import { mapLayerNames } from "../layerVisibility";
import { layerTime } from "../layerTime";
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
  readCamera: () => CameraState;
}) {
  const reportScroll = useRef<number | null>(null);
  const open = !!reading;
  useLayoutEffect(() => {
    const panel = document.getElementById("chrome-rail");
    if (!panel || reportScroll.current === null) return;
    panel.scrollTop = open ? 0 : reportScroll.current;
    if (open) panel.querySelector<HTMLElement>(".report-reading-nav button")?.focus({ preventScroll: true });
    else reportScroll.current = null;
  }, [open]);
  const { area, hold } = useReadingArea(readCamera, !!markId);
  const ranked = groups.map((group) => ({
    ...group,
    rows: [...group.rows].sort(
      (a, b) => distanceKm(area.lon, area.lat, a.lon, a.lat) - distanceKm(area.lon, area.lat, b.lon, b.lat),
    ),
  }));
  const source = archived ? undefined : feeds.rows.find((row) => row.id === layer);
  const failed = enabled && source?.state === "failed";
  const pending = enabled && source?.state === "pending";
  return (
    <>
      {reading}
      <section hidden={open} aria-label={mapLayerNames[layer] + " reports"} className="layer-reports">
        {children}
        <p>This time window also applies to earthquake reports.</p>
        {failed || pending ? (
          <div className="report-source-state">
            <p role="status">
              {failed ? "GDACS didn’t respond." : "Checking GDACS…"}
              {source?.lastCheck !== undefined && groups.length > 0
                ? " Showing reports received " + layerTime(source.lastCheck) + "."
                : ""}
            </p>
            {failed && (
              <button type="button" className="layer-solo" onClick={() => retryHazard(layer)}>
                Check again
              </button>
            )}
          </div>
        ) : null}
        {groups.length ? (
          <HazardList
            hazards={ranked}
            markId={markId}
            onHazard={(id) => {
              reportScroll.current = document.getElementById("chrome-rail")?.scrollTop ?? null;
              hold();
              onHazard(id);
            }}
            inline
          />
        ) : quietCyclones ? (
          <QuietCycloneLinks at={at} map={flat} />
        ) : null}
      </section>
    </>
  );
}
