import { earthPickerTrigger } from "../earthPickerOrigin";
import { passageRecord } from "../tonga/honolulu";
import { readHistoryPanel, rememberHistoryQuery } from "../historyPanel";
import { spanDeg } from "../../geo/sphere";
import { storyPlace, type StoryPlace } from "../discovery/places";
import { useCallback, useRef, useState } from "react";
import { tidePorts } from "../journeys/coastRoute";
import { riverBasins } from "./riverGauges";
import type { EarthStoryData } from "../earth-stories/types";
import type { EarthStoryId } from "../earth-stories/catalogue";
import type { StoryMoment } from "./storyMoment";
import type { ObservationId } from "./catalogue";
import type { ReplayId } from "./replays";
import type { ObservationView } from "./types";
import type { CameraState } from "../../globe/controls";
import type { MapLayerPresentation } from "../weatherLayers";
import type { JourneyArrival } from "../journeys/connectedStops";

export type AfterDarkArchive = "lights" | "shadow";
export type StoryId = ObservationId | AfterDarkArchive | ReplayId | EarthStoryId | "kilauea";

export function useObservationDeck(
  shared?: StoryMoment,
  before = () => {},
  initialMap = shared?.map ?? false,
  linkedCamera?: CameraState,
) {
  const checkpoint = useRef(before);
  checkpoint.current = before;
  const forecastRuns = useRef(new Map<string, EarthStoryData>());
  const memory = useRef(new Map<string, StoryMoment>(shared ? [[shared.id, shared]] : []));
  const recipient = useRef(Boolean(shared));
  const [entry, setEntry] = useState<StoryId | null>((shared?.id as StoryId) ?? null);
  const [trigger, setTrigger] = useState<string | null>(null);
  const [view, setView] = useState<ObservationView | null>(null);
  const [map, setProjection] = useState(initialMap);
  const queuedProjection = useRef<boolean>();
  const journeyCamera = useRef(linkedCamera);
  const crossing = useRef(false);
  const folding = useRef(false);
  const layerScan = useRef<JourneyArrival["layerFrame"]>();
  const runningCameraKey = useRef<string>();
  const published = useRef<StoryId | null>(null);
  const departure = useRef<StoryPlace>();
  const destination = useRef<StoryPlace>();
  const preview = useRef<StoryPlace>();
  const openingView = useRef<ObservationView | MapLayerPresentation>();
  const setMap = useCallback((next: boolean) => {
    queuedProjection.current = undefined;
    setProjection(next);
  }, []);
  const [query, setQuery] = useState(() => readHistoryPanel()?.query ?? "");
  const [revision, setRevision] = useState(0);
  const pending = useRef(false);
  const active = useRef(entry);
  active.current = entry;
  const projection = useRef(map);
  projection.current = map;
  const update = useCallback(
    (next: ObservationView | null, release = false) => {
      if (active.current !== entry) return;
      const map = queuedProjection.current ?? projection.current;
      if (next || release) {
        openingView.current = undefined;
        pending.current = false;
        published.current = next ? entry : null;
        if (next?.follow || (runningCameraKey.current && runningCameraKey.current !== next?.cameraKey))
          journeyCamera.current = undefined;
        runningCameraKey.current = next?.cameraKey;
        if (queuedProjection.current !== undefined) setMap(map);
      }
      const pose = journeyCamera.current;
      const localPoint =
        pose && (entry === "wind" || entry === "lightning") && trigger === `open-layer-${entry}-story`
          ? pose
          : undefined;
      const surface = localPoint && next?.frame.windGrid ? { ...next.frame } : undefined;
      if (surface) delete surface.paths;
      setView((previous) =>
        next
          ? {
              ...next,
              ...(crossing.current ? { crossing: true } : {}),
              ...(trigger === earthPickerTrigger ? { fromLiveLayers: true } : {}),
              ...(folding.current ? { departing: true } : {}),
              ...(pose ? { target: pose, holdGeography: false } : {}),
              ...(localPoint ? { layerLocation: localPoint } : {}),
              ...(localPoint && entry === "lightning"
                ? { frame: { ...next.frame, lightningAt: next.frame.at } }
                : {}),
              ...(surface ? { frame: surface } : {}),
              cameraKey:
                next.cameraKey === "oahu"
                  ? "oahu"
                  : [entry ?? "observation", next.cameraKey].filter(Boolean).join(":"),
            }
          : pending.current
            ? previous
            : null,
      );
      const id = active.current;
      if (id && next) memory.current.set(id, { ...memory.current.get(id), id, map, at: next.frame.at });
    },
    [entry, setMap, trigger],
  );
  const remember = useCallback(
    (part: Partial<StoryMoment>) => {
      if (active.current !== entry) return;
      const id = active.current;
      if (id) memory.current.set(id, { id, map: projection.current, ...memory.current.get(id), ...part });
    },
    [entry],
  );
  const current = useCallback(() => {
    const id = active.current;
    if (id !== entry) return;
    return id ? { ...memory.current.get(id), id, map: projection.current } : undefined;
  }, [entry]);
  const session = {
    shared: recipient.current,
    forecastRuns: forecastRuns.current,
    departure: departure.current,
    destination: destination.current,
    initial: entry ? memory.current.get(entry) : undefined,
    id: entry,
    remember,
    current,
  };

  const close = useCallback(() => {
    checkpoint.current();
    const id = active.current;
    if (id) memory.current.set(id, { ...memory.current.get(id), id, map: projection.current });
    pending.current = false;
    openingView.current = undefined;
    published.current = null;
    departure.current = destination.current = undefined;
    preview.current = undefined;
    journeyCamera.current = undefined;
    crossing.current = folding.current = false;
    active.current = null;
    setView(null);
    setEntry(null);
    setTrigger(null);
    setMap(false);
  }, [setMap]);
  const snapshot = { entry, trigger, map, query, recipient: recipient.current };
  return {
    entry,
    revision,
    preview: preview.current,
    sceneView: view ?? (pending.current ? openingView.current : undefined),
    capture: (camera?: CameraState) => ({ ...snapshot, moment: current(), camera }),
    restore(saved: typeof snapshot & { moment?: StoryMoment | undefined; camera?: CameraState | undefined }) {
      openingView.current = undefined;
      recipient.current = saved.recipient;
      pending.current = false;
      departure.current = destination.current = undefined;
      preview.current = undefined;
      journeyCamera.current = saved.entry ? saved.camera : undefined;
      crossing.current = folding.current = false;
      published.current = null;
      if (saved.entry && saved.moment) memory.current.set(saved.entry, saved.moment);
      runningCameraKey.current = undefined;
      active.current = saved.entry;
      setRevision((value) => value + 1);
      setEntry(saved.entry);
      setTrigger(saved.trigger);
      setMap(saved.map);
      setQuery(saved.query);
      // Restoring presentation clears the deck in this batch; the outgoing render still owns the terrain.
      setView(
        saved.moment?.chapter === "oahu" && view?.cameraKey === "oahu"
          ? { ...view, follow: undefined, holdGeography: true, capture: false }
          : null,
      );
    },
    trigger,
    historyKey:
      trigger === passageRecord
        ? passageRecord
        : entry === "tide" && session.initial?.chapter === "oahu"
          ? "oahu-tide"
          : entry,
    setTrigger,
    returnTo(fallback: string, closeView: () => void) {
      const origin = trigger;
      closeView();
      setTrigger(null);
      requestAnimationFrame(() => {
        const target = [origin, fallback, "observatory-scenes", "browse-stories"]
          .map((id) => (id ? document.getElementById(id) : null))
          .find((element) => element?.getClientRects().length);
        target?.focus({ preventScroll: true });
      });
    },
    view,
    shownSource: published.current,
    map,
    update,
    depart(id: StoryId) {
      if (!view || published.current !== id || (id === "glacier" && !view.image)) return false;
      folding.current = true;
      setView({ ...view, departing: true });
      return true;
    },
    setMap,
    session,
    getMoment: current,
    query,
    layerScan: layerScan.current,
    setQuery(next: string) {
      rememberHistoryQuery(next);
      setQuery(next);
    },
    open(next: StoryId, from: string, resume?: StoryMoment | null, arrival?: JourneyArrival) {
      before();
      recipient.current = false;
      setRevision((value) => value + 1);
      if (resume === null) {
        memory.current.delete(next);
        if (next === "atmospheric-river") forecastRuns.current.clear();
      }
      if (resume?.id === next) memory.current.set(next, resume);
      pending.current = true;
      journeyCamera.current = arrival?.pose;
      layerScan.current = arrival?.layerFrame;
      crossing.current = arrival?.crossing === true;
      folding.current = false;
      runningCameraKey.current = undefined;
      preview.current = arrival?.preview;
      const camera = arrival?.openingCamera;
      openingView.current =
        arrival?.openingLayers ??
        (camera
          ? {
              kind: "observation",
              holdGeography: true,
              layerLocation: camera,
              target: camera,
              frame: { at: Date.now() },
              image: null,
              capture: false,
            }
          : undefined);
      const buoy =
        next === "tide" && published.current === "tsunami" ? view?.frame.modeledArrival : undefined;
      const fromPlace =
        arrival?.departure ??
        (buoy ? { lon: buoy.lon, lat: buoy.lat, label: "Selected DART buoy" } : undefined) ??
        (published.current ? storyPlace(published.current) : undefined);
      const basin =
        next === "river"
          ? (riverBasins.find(({ id }) => id === resume?.choice) ?? riverBasins[0])
          : undefined;
      const place =
        basin?.anchor ??
        (next === "tide" ? tidePorts.find(({ id }) => id === resume?.choice) : storyPlace(next));
      destination.current = place;
      const retain = arrival?.keepForecast && published.current === "atmospheric-river";
      departure.current =
        fromPlace && place && spanDeg(fromPlace.lon, fromPlace.lat, place.lon, place.lat) >= 24
          ? fromPlace
          : undefined;
      active.current = next;
      setTrigger(from);
      const localPose =
        (next === "wind" || next === "lightning") && from === `open-layer-${next}-story`
          ? arrival?.pose
          : undefined;
      const layerFrame = arrival?.layerFrame;
      setView((previous) =>
        localPose && layerFrame
          ? {
              kind: "observation",
              holdGeography: true,
              layerLocation: localPose,
              target: localPose,
              frame:
                next === "wind"
                  ? { at: layerFrame.at, ...(layerFrame.windGrid ? { windGrid: layerFrame.windGrid } : {}) }
                  : { ...layerFrame, lightningAt: layerFrame.at },
              image: null,
              capture: false,
            }
          : previous && (retain || (resume?.chapter === "oahu" && previous.cameraKey === "oahu"))
            ? { ...previous, follow: undefined, holdGeography: true, capture: false }
            : previous
              ? {
                  kind: "observation",
                  ...(previous.cameraKey ? { cameraKey: previous.cameraKey } : {}),
                  holdGeography: true,
                  target: previous.target,
                  frame: { at: previous.frame.at },
                  image: null,
                  capture: false,
                  ...(previous.lens ? { lens: previous.lens } : {}),
                }
              : null,
      );
      const nextMap = arrival?.map ?? memory.current.get(next)?.map ?? projection.current;
      if (view) queuedProjection.current = nextMap;
      else setMap(nextMap);
      setEntry(next);
    },
    close,
  };
}
