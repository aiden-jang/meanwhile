import { useEffect, useLayoutEffect, useRef, type MutableRefObject } from "react";
import type { Feed } from "./feed";
import type { Filters } from "../data/types";
import type { CameraState } from "../globe/controls";
import { dayRange } from "../sources/archive";
import { encode, type Permalink } from "./permalink";
import { clamp } from "./scrub";
import { readingLocationHeld, replaceViewLocation } from "./viewLocation";
import type { VisitPosition } from "./visitor/library";

interface Props {
  featured: boolean | "shared";
  feed: Feed;
  filters: Filters;
  selected: string | null;
  ramp: Permalink["ramp"];
  sectionLine: Permalink["section"];
  loadedDay: Permalink["day"];
  pendingDay: Permalink["day"];
  incoming: { day: Permalink["day"] | undefined; event: Permalink["event"]; mark: Permalink["mark"] };
  markId: string | null;
  at: number | null;
  playing: boolean;
  mapOn: boolean;
  presentation: "observe" | "explore";
  scene: Permalink["scene"];
  catalogue: Permalink["catalogue"];
  observatory: {
    getMoment: () => Permalink["story"];
    navigation: { key: string };
    observations: { map: boolean };
    depthFocus: {
      archiveReading?: { id: NonNullable<Permalink["depthEvent"]> };
      descent?: boolean | undefined;
      sweepKm?: number | undefined;
    } | null;
    floatDive: { entry: VisitPosition["float"] };
  };
  layers: Permalink["layers"];
  layerTimes: Permalink["layerTimes"];
  radarPlace: Permalink["radarPlace"];
  camera: MutableRefObject<CameraState>;
  lastWritten: MutableRefObject<string>;
}

export function useSharedLocation({
  featured,
  feed,
  filters,
  selected,
  ramp,
  sectionLine,
  loadedDay,
  pendingDay,
  incoming: { day: incomingDay, event: pendingEvent, mark: pendingMark },
  markId,
  at,
  playing,
  mapOn,
  presentation,
  scene,
  catalogue,
  observatory: {
    getMoment,
    navigation: { key: navigationKey },
    observations: { map: storyMap },
    depthFocus,
    floatDive: { entry: resumedFloat },
  },
  layers,
  layerTimes,
  radarPlace,
  camera,
  lastWritten,
}: Props) {
  const depthEvent = depthFocus?.archiveReading?.id;
  const descent = depthFocus?.descent ? depthFocus.sweepKm : undefined;
  const pendingSpan = pendingDay ? dayRange(pendingDay) : null;
  const cursor = pendingSpan ? clamp({ at, playing }, pendingSpan).at : at;
  const heldCursor = playing ? null : cursor;
  const sharedCursor = useRef(cursor);
  sharedCursor.current = cursor;
  const storyMoment = useRef(getMoment);
  storyMoment.current = getMoment;
  useLayoutEffect(() => {
    /* Never overwrite a hash this app did not write. See ARCHITECTURE.md#srcappusesharedlocationts. */
    const write = (): void => {
      if (readingLocationHeld() || window.location.hash !== lastWritten.current) return;
      if (featured === "shared") return;
      if (/^\/share\/(live|day|pair|week|tonight)\//.test(window.location.pathname)) {
        replaceViewLocation("/");
        lastWritten.current = window.location.hash;
      }
      if (featured) {
        if (window.location.hash) {
          replaceViewLocation(window.location.pathname + window.location.search);
          lastWritten.current = window.location.hash;
        }
        return;
      }
      const day = pendingDay ?? loadedDay;
      const sameScope = day === loadedDay;
      const incomingScope = day === (incomingDay ?? null);
      const reading = sameScope && selected ? feed.store.get(selected)?.primary : undefined;
      const fragment = encode({
        ...camera.current,
        minMagnitude: filters.minMagnitude,
        windowHours: filters.windowMs / 3_600_000,
        sources: [...filters.sources],
        ramp,
        flat: depthEvent ? storyMap : mapOn,
        ...(depthEvent ? { depthEvent } : {}),
        ...(descent === undefined ? {} : { descent }),
        presentation,
        ...(scene ? { scene } : {}),
        ...(catalogue && !depthEvent ? { catalogue } : {}),
        story: storyMoment.current(),
        ...(layers ? { layers } : {}),
        ...(layerTimes ? { layerTimes } : {}),
        ...(radarPlace && presentation === "explore" && !catalogue && !day ? { radarPlace } : {}),
        event: reading ? `${reading.source}:${reading.id}` : incomingScope ? pendingEvent : null,
        day,
        mark: sameScope ? markId : incomingScope ? pendingMark : null,
        section: sectionLine,
        cursor: sharedCursor.current,
      });
      if (`#${fragment}` !== window.location.hash) replaceViewLocation(`#${fragment}`);
      // Skip no-op writes: the SPA beacon counts each replacement as a page view.
      lastWritten.current = window.location.hash;
    };
    write();
    const timer = window.setInterval(write, 1000);
    window.addEventListener("pagehide", write);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", write);
    };
  }, [
    featured,
    filters,
    selected,
    ramp,
    sectionLine,
    loadedDay,
    pendingDay,
    incomingDay,
    pendingEvent,
    pendingMark,
    markId,
    heldCursor,
    mapOn,
    presentation,
    scene,
    depthEvent,
    descent,
    catalogue,
    navigationKey,
    storyMap,
    resumedFloat,
    layers,
    layerTimes,
    radarPlace,
    feed,
    camera,
    lastWritten,
  ]);

  // A pasted fragment does not reload the page, and App decodes the permalink only when it mounts.
  useEffect(() => {
    const onHashChange = (): void => {
      if (window.location.hash !== lastWritten.current) window.location.reload();
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [lastWritten]);
}
