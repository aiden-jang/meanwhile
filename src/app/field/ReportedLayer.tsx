import { useLayoutEffect, useRef, type ReactNode } from "react";
import { distanceKm } from "../../geo/sphere";
import type { CameraState } from "../../globe/controls";
import { useReadingArea } from "./useReadingArea";
import type { FeedStatus } from "../feedStatus";
import type { HazardGroup } from "../hazards";
import { HazardList } from "../HazardList";
import { mapLayerNames } from "../layerVisibility";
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
        <p>This time window also applies to earthquake reports.</p>
        {!open && sourceState}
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
