import { useCallback, useRef } from "react";
import { reportAnalytics } from "../../analytics/browser";
import type { QuakePresentation } from "./useQuakeSelection";
import type { DepthRecord } from "../data/depthRecords";
import type { visibleHazards } from "./layerVisibility";
import type { createFeed } from "./feed";
import type { useGlobeCamera } from "./useGlobeCamera";
import type { RecordedSubject } from "./field/recordedReports";
import { findSubject, reportLayerFor, type MarkSubject } from "./MarkCard";
import { stormCamera } from "./storm/stormCamera";
import { liftForPanel } from "./panelLift";
import { tick } from "./touch";
import { revealReadingInWorld } from "../globe/annotationInput";

export function useWorldSelection({
  onGlobe,
  reportOpen,
  observing,
  enterExplore,
  camera,
  flyTo,
  nearbyOrigin,
  followStorm,
  openReport,
  setMarkId,
  setSelected,
  feed,
}: Pick<ReturnType<typeof useGlobeCamera>, "camera" | "flyTo"> & {
  onGlobe: ReturnType<typeof visibleHazards>;
  reportOpen: boolean;
  observing: boolean;
  enterExplore: () => void;
  nearbyOrigin: DepthRecord | undefined;
  followStorm: boolean;
  openReport: (
    id: string,
    layer: ReturnType<typeof reportLayerFor>,
    fromWorld: boolean,
    storm: boolean,
    recorded?: RecordedSubject,
  ) => void;
  setMarkId: (id: string | null) => void;
  setSelected: (key: string | null, presentation?: QuakePresentation) => void;
  feed: ReturnType<typeof createFeed>;
}) {
  const reportOpenRef = useRef(reportOpen);
  reportOpenRef.current = reportOpen;
  const onGlobeRef = useRef(onGlobe);
  onGlobeRef.current = onGlobe;
  const observingRef = useRef(observing);
  observingRef.current = observing;
  const follow = useRef(followStorm);
  follow.current = followStorm;
  const report = useRef(openReport);
  report.current = openReport;
  const openMark = useCallback(
    (found: MarkSubject, fromWorld: boolean, recorded?: RecordedSubject) => {
      const openStorm = found.kind === "cyclone" && follow.current;
      const id = `${found.kind}:${found.subject.id}`;
      report.current(id, reportLayerFor(found), fromWorld, openStorm, recorded);
      reportAnalytics({ name: "event_opened" });
      if (fromWorld) return;
      const target =
        openStorm && (recorded || camera.current.zoom < 11.9)
          ? stormCamera(found.subject)
          : { ...found.subject, zoom: Math.max(camera.current.zoom, 2.2) };
      flyTo.current(target.lon, target.lat, target.zoom, openStorm ? liftForPanel() : 0);
    },
    [camera, flyTo],
  );
  const selectMark = useCallback(
    (id: string | null, fromWorld = false) => {
      if (id === null) {
        if (!reportOpenRef.current) setMarkId(null);
        return;
      }
      const found = findSubject(id, onGlobeRef.current);
      if (found) openMark(found, fromWorld);
    },
    [openMark, setMarkId],
  );
  const selectRecorded = (report: RecordedSubject) => openMark(report, false, report);
  const selectWorldMark = useCallback((id: string | null) => selectMark(id, true), [selectMark]);
  const selectQuake = useCallback(
    (key: string | null, presentation: QuakePresentation = "panel") => {
      if (key === null && reportOpenRef.current) return;
      if (key !== null && presentation !== "recent-detail") tick();
      setMarkId(null);
      setSelected(key, key === null ? "panel" : presentation);
      /* `Math.max`, so pinning never zooms somebody out of the view they chose. */
      if (key === null) return;
      const quake = feed.store.get(key);
      if (!quake) return;
      if (observingRef.current) enterExplore();
      if (presentation !== "recent-detail") reportAnalytics({ name: "event_opened" });
      if (nearbyOrigin) revealReadingInWorld(quake.primary, nearbyOrigin);
      else
        flyTo.current(
          quake.primary.lon,
          quake.primary.lat,
          Math.max(camera.current.zoom, 1.9),
          presentation === "recent" ? 0 : liftForPanel(),
        );
    },
    [enterExplore, camera, flyTo, nearbyOrigin, feed, setMarkId, setSelected],
  );
  function openRecentDetails(key: string) {
    selectQuake(key, "recent-detail");
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLButtonElement>(
          '.zone-panel[aria-label="Pinned earthquake"][data-open="true"] button',
        )
        ?.focus({ preventScroll: true }),
    );
  }
  return { selectMark, selectRecorded, selectWorldMark, selectQuake, openRecentDetails };
}
