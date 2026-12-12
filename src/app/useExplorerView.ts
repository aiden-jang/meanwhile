import { useRef, useState, type SetStateAction } from "react";
import type { LayerReport } from "./field/QuakeReading";
import type { DepthRecord } from "../data/depthRecords";
import type { CameraState } from "../globe/controlsTypes";
import type { Permalink } from "./permalink";
import { useFloatingChrome } from "./useNarrow";
import { useStoredFlag } from "./useStored";
import type { useObservatory } from "./useObservatory";
import { reportAnalytics } from "../../analytics/browser";
import { flyToEvent, type useGlobeCamera } from "./useGlobeCamera";
import type { explorerReadings } from "./explorerReadings";
import { findHeadings, type ExploreTarget, type ReportTarget } from "./visitor/observatorySearch";
import { restorePanel } from "./panelReturn";
import type { SkyCity } from "../geo/tonight";
import { returnToScene, sceneEntry } from "./continuity/sceneEntry";
import type { RecordedSubject } from "./field/recordedReports";
import type { MapLayer } from "./layerVisibility";
import type { WorldSubject, WorldVisit } from "./continuity/worldSubject";
import type { CityWeatherLayers, CityWeatherVisit } from "./tonight/cityWeather";

type SceneVisit = ReturnType<ReturnType<typeof useObservatory>["navigation"]["capture"]>;
type Nearby = { record: DepthRecord; map: boolean; from: SceneVisit; camera: CameraState };
type Visit = {
  layerReport?: LayerReport;
  layerListEntry?: MapLayer;
  panel?: boolean | undefined;
  nearby?: Nearby;
  world?: WorldVisit;
  city?: CityWeatherVisit;
  destination?: string | undefined;
  reportFromWorld?: boolean;
  recordedReport?: RecordedSubject | undefined;
  find?: { entry: number; destination: string; back: () => void; reading?: ReportTarget };
};
type Camera = Pick<ReturnType<typeof useGlobeCamera>, "read" | "flyTo">;
type Readings = ReturnType<typeof explorerReadings>;

export function useExplorerView(shared: Partial<Permalink>) {
  const linkedMap = shared.section ? true : shared.flat;
  const [preferredMap, saveMap, restoreMap] = useStoredFlag("flat", false, linkedMap);
  const [railOpen, saveRailOpen] = useStoredFlag(
    "railOpen",
    true,
    shared.radarPlace || shared.mark?.startsWith("cyclone:") ? true : undefined,
  );
  const [visit, setVisit] = useState<Visit>({});
  const findEntries = useRef(0);
  const lastFree = useRef<{ preferredMap: boolean; camera: CameraState }>();
  const chromeFloats = useFloatingChrome();
  const { nearby, city, world } = visit;
  function setFlat(map: SetStateAction<boolean>, update = saveMap) {
    if (world || nearby || city) {
      setVisit((current) => {
        const key = current.world ? "world" : current.nearby ? "nearby" : "city";
        const scope = current[key];
        return scope
          ? { ...current, [key]: { ...scope, map: typeof map === "function" ? map(scope.map) : map } }
          : current;
      });
    } else update(map);
  }
  return {
    nearby,
    layerReport: visit.layerReport,
    openLayerReport(report: LayerReport) {
      setVisit((current) => ({ ...current, panel: true, layerReport: report }));
    },
    layerListEntry: visit.layerListEntry,
    openLayerFromList(id: MapLayer) {
      setVisit((current) => ({ ...current, panel: true, layerListEntry: id }));
    },
    city,
    world,
    destination: visit.destination,
    reportFromWorld: visit.reportFromWorld === true,
    recordedReport: visit.recordedReport,
    openReport(destination: string, reportFromWorld: boolean, recordedReport?: RecordedSubject) {
      setVisit({ panel: true, destination, reportFromWorld, recordedReport });
    },
    findEntry: visit.find?.entry,
    findReturn: visit.find,
    lastFree,
    chromeFloats,
    railOpen: visit.panel ?? railOpen,
    mapOn: world?.map ?? nearby?.map ?? city?.map ?? preferredMap,
    setFlat,
    restoreFlat: (map: boolean) => setFlat(map, restoreMap),
    setRailOpen(open: boolean) {
      if (visit.panel !== undefined) setVisit((current) => ({ ...current, panel: open }));
      else saveRailOpen(open);
    },
    open(panel: boolean | undefined, destination?: string) {
      setVisit({ panel, destination });
    },
    openFind(target: ExploreTarget, back: () => void) {
      const entry = ++findEntries.current;
      const find =
        target.kind === "report"
          ? { entry, destination: target.report.key, reading: target, back }
          : { entry, destination: target.kind === "place" ? target.name : target.id, back };
      setVisit({ panel: true, destination: find.destination, find });
    },
    openLayers(map?: boolean) {
      if (map !== undefined && map !== preferredMap) restoreMap(map);
      setVisit({});
      saveRailOpen(true);
    },
    openNearby(record: DepthRecord, camera: CameraState, from: SceneVisit, world?: WorldVisit) {
      setVisit({
        panel: true,
        nearby: { record, camera, from, map: from.deck.map },
        ...(world ? { world } : {}),
      });
    },
    openWorld(world: WorldVisit) {
      setVisit({ panel: true, world });
    },
    changeWorldLayer(layer: MapLayer, on: boolean) {
      setVisit((current) =>
        current.world
          ? { ...current, world: { ...current.world, layers: { ...current.world.layers, [layer]: on } } }
          : current,
      );
    },
    openCity(city: CityWeatherVisit) {
      setVisit({ panel: true, city });
    },
    changeCityLayer(layer: keyof CityWeatherLayers, on: boolean) {
      setVisit((current) =>
        current.city
          ? { ...current, city: { ...current.city, layers: { ...current.city.layers, [layer]: on } } }
          : current,
      );
    },
    capture: () => ({ preferredMap, visit }),
    restore(saved: { preferredMap: boolean; visit: Visit }) {
      if (saved.preferredMap !== preferredMap) restoreMap(saved.preferredMap);
      setVisit(saved.visit);
    },
  };
}

export function explorerEntrances(
  explorer: ReturnType<typeof useExplorerView>,
  observatory: ReturnType<typeof useObservatory>,
  camera: Camera,
  stopTour: () => void,
  readings: Readings,
  returnToLive: () => void,
) {
  function present(panel: boolean | undefined, prepare?: () => void) {
    reportAnalytics({ name: "explore_opened" });
    if (panel === false) observatory.navigation.requestExploreFocus("explorer-fold");
    observatory.exploreScene(() => {
      stopTour();
      if (prepare) prepare();
      else explorer.open(panel);
    });
  }
  const open = (panel?: boolean) => present(panel);
  function resume() {
    const previous =
      observatory.observing || explorer.nearby || explorer.city || explorer.world
        ? explorer.lastFree.current
        : undefined;
    const focus = "explorer-layers-tab";
    observatory.navigation.requestExploreFocus(focus);
    observatory.browser.show("layers");
    present(true, () => {
      readings.clear();
      readings.inspect(null);
      readings.closeRadarRewind();
      explorer.openLayers(previous?.preferredMap);
    });
    if (previous) {
      const { lon, lat, zoom } = previous.camera;
      camera.flyTo.current(lon, lat, zoom);
    }
    requestAnimationFrame(() => restorePanel({ scrollTarget: "chrome-rail", scroll: 0, focus }));
  }
  function report(id: string, layer: MapLayer, fromWorld: boolean, storm: boolean, past?: RecordedSubject) {
    const destination = storm ? "storm" : "report";
    if (explorer.destination !== destination) {
      if (fromWorld) document.getElementById("globe-view")?.focus({ preventScroll: true });
      observatory.checkpoint.current();
    }
    const prepare = () => {
      readings.clear();
      readings.closeRadarRewind();
      readings.selectHazard(id);
      if (!storm) readings.inspect(layer);
      explorer.openReport(destination, fromWorld, past);
    };
    const focus = storm ? "live-storm-title" : "close-report-reading";
    observatory.browser.show("layers");
    if (observatory.observing) {
      observatory.navigation.requestExploreFocus(focus);
      present(true, prepare);
    } else prepare();
    if (!storm) requestAnimationFrame(() => restorePanel({ scrollTarget: "chrome-rail", scroll: 0, focus }));
  }
  function find(target: ExploreTarget) {
    const focus = findHeadings[target.kind];
    const source = sceneEntry();
    const pose = { ...camera.read.current() };
    const from = observatory.navigation.capture(pose);
    const before = explorer.capture();
    const reading = readings.capture();
    const backToFind = () => {
      if (target.kind === "report" && returnToScene(source)) return;
      observatory.checkpoint.current();
      explorer.restore(before);
      observatory.navigation.restore(from);
      readings.restore(reading);
      camera.flyTo.current(pose.lon, pose.lat, pose.zoom);
    };
    observatory.navigation.requestExploreFocus(focus);
    observatory.browser.show("layers");
    present(true, () => {
      readings.clear();
      if (target.kind === "report") readings.closeRadarRewind();
      if (target.kind === "place") readings.locate(target);
      readings.inspect(target.kind === "layer" ? target.id : null);
      explorer.openFind(target, backToFind);
    });
    if (target.kind === "report") flyToEvent(camera.flyTo.current, target.report, 2.2);
    else if (target.kind === "place") camera.flyTo.current(target.lon, target.lat, 2.2);
    requestAnimationFrame(() => restorePanel({ scrollTarget: "chrome-rail", scroll: 0, focus }));
  }
  function pickDate() {
    open(true);
    readings.inspect("earthquakes");
    observatory.browser.show("layers");
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>("#archive-day, #archive-return")?.focus(),
    );
  }
  function cityWeather(city: SkyCity, at: number) {
    const pose = { ...camera.read.current() };
    const from = observatory.navigation.capture(pose);
    observatory.navigation.requestExploreFocus("city-weather-title");
    observatory.browser.show("layers");
    present(true, () => {
      readings.clear();
      readings.inspect(null);
      returnToLive();
      explorer.openCity({ city, at, from, map: from.deck.map, layers: { radar: true, wind: true } });
    });
    camera.flyTo.current(pose.lon, pose.lat, pose.zoom);
  }
  function backToSky() {
    const city = explorer.city;
    if (!city) return;
    const { from } = city;
    observatory.navigation.restore({
      ...from,
      sky: { ...from.sky, orbit: false },
      deck: { ...from.deck, map: false },
    });
    explorer.open(undefined);
    requestAnimationFrame(() =>
      document.getElementById("see-observing-city")?.focus({ preventScroll: true }),
    );
  }
  function showStories() {
    observatory.browser.show("stories");
    observatory.browser.select(null);
    observatory.browser.fold("full-catalogue", false);
    explorer.setRailOpen(true);
    requestAnimationFrame(() =>
      restorePanel({ scrollTarget: "chrome-rail", scroll: 0, focus: "explorer-stories-tab" }),
    );
  }
  function openLayer(layer: MapLayer) {
    observatory.browser.show("layers");
    readings.clearIsolation();
    explorer.changeWorldLayer(layer, true);
    readings.inspect(layer);
    explorer.setRailOpen(true);
    requestAnimationFrame(() =>
      restorePanel({ scrollTarget: "chrome-rail", scroll: 0, focus: "layer-inspector-title" }),
    );
  }
  function continueAt(
    subject: WorldSubject,
    opener?: HTMLElement,
    leave?: () => void,
    map = observatory.observing ? observatory.observations.map : explorer.mapOn,
  ) {
    opener?.focus({ preventScroll: true });
    observatory.checkpoint.current();
    const source = sceneEntry();
    const focus = "place-title";
    observatory.navigation.requestExploreFocus(focus);
    observatory.browser.show("layers");
    observatory.browser.fold("full-catalogue", false);
    present(true, () => {
      observatory.browser.select(null);
      leave?.();
      readings.clear();
      readings.closeRadarRewind();
      readings.clearIsolation();
      readings.inspect(null);
      readings.locate(subject.point);
      returnToLive();
      explorer.openWorld({ subject, source, map });
    });
    const pose = camera.read.current();
    const point = subject.point;
    camera.flyTo.current(point.lon, point.lat, subject.zoom ?? Math.max(1.45, Math.min(pose.zoom, 2.2)));
    requestAnimationFrame(() => restorePanel({ scrollTarget: "chrome-rail", scroll: 0, focus }));
  }
  function backToWorld() {
    if (!returnToScene(explorer.world?.source)) resume();
  }
  function nearby(record: DepthRecord, fromFiji = false) {
    const pose = { ...camera.read.current() };
    const from = observatory.navigation.capture(pose);
    const fromEntry = sceneEntry();
    const world = fromFiji
      ? {
          subject: {
            point: { lon: record.lon, lat: record.lat, name: "Fiji region" },
            from: "Fiji",
            layer: "earthquakes" as const,
            stories: ["rupture", "fault"],
            reading: {
              label: "Recorded earthquake",
              at: Date.parse(record.at),
              precision: "date" as const,
              value: `${record.scale} ${record.magnitude.toFixed(1)} · ${record.depthKm} km deep`,
            },
          },
          map: from.deck.map,
          source: fromEntry,
        }
      : undefined;
    observatory.navigation.requestExploreFocus("cutaway-nearby-title");
    observatory.browser.show("layers");
    observatory.exploreScene(() => {
      stopTour();
      if (world) {
        observatory.browser.select(null);
        observatory.browser.fold("full-catalogue", false);
      }
      readings.clear();
      readings.inspect("earthquakes");
      returnToLive();
      explorer.openNearby(record, pose, from, world);
    });
    if (world) camera.flyTo.current(record.lon, record.lat, Math.max(1.55, Math.min(pose.zoom, 2.1)));
  }
  function back() {
    const saved = explorer.nearby;
    if (!saved || returnToScene(explorer.world?.source)) return;
    observatory.navigation.restore(saved.from);
    readings.clear();
    explorer.open(undefined);
    const { lon, lat, zoom } = saved.camera;
    camera.flyTo.current(lon, lat, zoom);
    requestAnimationFrame(() =>
      document.getElementById("explore-nearby-earthquakes")?.focus({ preventScroll: true }),
    );
  }
  function allLayers() {
    observatory.checkpoint.current();
    readings.clear();
    readings.inspect(null);
    if (explorer.world) {
      explorer.openWorld(explorer.world);
      readings.locate(explorer.world.subject.point);
    } else explorer.open(true);
    requestAnimationFrame(() =>
      restorePanel({ scrollTarget: "chrome-rail", scroll: 0, focus: "inspect-earthquakes" }),
    );
  }
  return {
    open,
    resume,
    hasPreviousView: () => explorer.lastFree.current !== undefined,
    find,
    report,
    nearby,
    back,
    allLayers,
    pickDate,
    cityWeather,
    backToSky,
    continueAt,
    world: explorer.world,
    hasReadingContext: (point: { lon: number; lat: number } | null) =>
      !!explorer.world && (!!explorer.nearby || point === explorer.world.subject.point),
    backToWorld,
    showStories,
    openLayer,
    findReturn: explorer.findReturn,
  };
}
