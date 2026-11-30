import { useCallback, useRef } from "react";
import { reportAnalytics } from "../../analytics/browser";
import type { DepthRecord } from "../data/depthRecords";
import type { visibleHazards } from "./layerVisibility";
import type { createFeed } from "./feed";
import type { useGlobeCamera } from "./useGlobeCamera";
import { findSubject, reportLayerFor } from "./MarkCard";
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
  ) => void;
  setMarkId: (id: string | null) => void;
  setSelected: (key: string | null) => void;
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
  const selectMark = useCallback(
    (id: string | null, fromWorld = false) => {
      if (id === null) {
        if (!reportOpenRef.current) setMarkId(null);
        return;
      }
      const found = findSubject(id, onGlobeRef.current);
      if (!found) return;
      const openStorm = found.kind === "cyclone" && follow.current;
      report.current(id, reportLayerFor(found), fromWorld, openStorm);
      reportAnalytics({ name: "event_opened" });
      if (fromWorld) return;
      const target =
        openStorm && camera.current.zoom < 11.9
          ? stormCamera(found.subject)
          : { ...found.subject, zoom: Math.max(camera.current.zoom, 2.2) };
      flyTo.current(target.lon, target.lat, target.zoom, openStorm ? liftForPanel() : 0);
    },
    [camera, flyTo, setMarkId],
  );
  const selectWorldMark = useCallback((id: string | null) => selectMark(id, true), [selectMark]);
  const selectQuake = useCallback(
    (key: string | null) => {
      if (key === null && reportOpenRef.current) return;
      if (key !== null) tick();
      setMarkId(null);
      setSelected(key);
      /* `Math.max`, so pinning never zooms somebody out of the view they chose. */
      if (key === null) return;
      const quake = feed.store.get(key);
      if (!quake) return;
      if (observingRef.current) enterExplore();
      reportAnalytics({ name: "event_opened" });
      if (nearbyOrigin) revealReadingInWorld(quake.primary, nearbyOrigin);
      else
        flyTo.current(
          quake.primary.lon,
          quake.primary.lat,
          Math.max(camera.current.zoom, 1.9),
          liftForPanel(),
        );
    },
    [enterExplore, camera, flyTo, nearbyOrigin, feed, setMarkId, setSelected],
  );
  return { selectMark, selectWorldMark, selectQuake };
}
