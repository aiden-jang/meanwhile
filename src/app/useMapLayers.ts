import type { LiveStorm } from "./storm/useLiveStorm";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ObservationFrame } from "./observations/types";
import type { Filters } from "../data/types";
import { stored, store } from "./stored";
import {
  defaultMapLayers,
  isolateLayer,
  mapLayerNames,
  readMapLayerPreferences,
  withTargetLayer,
  type MapLayer,
  type MapLayers,
} from "./layerVisibility";
import { layerTime } from "./layerTime";
import { holdRadarScan } from "./radar/heldRadarScan";
import type { RadarLayerView, RadarReveal, RadarView } from "./radar/radarCamera";
import type { CityWeatherLayers } from "./tonight/cityWeather";
import type { FeedRow } from "./feedStatus";
import { latestLayerTimes, playbackLayers, type LayerTimes, type SharedLayers } from "./layerLink";
import {
  weatherLayers,
  weatherOverlay,
  composeMapLayers,
  emphasisLayer,
  type WeatherLayerId,
  type WeatherLayerView,
  type PlaybackLayer,
  type MapLayerPresentation,
} from "./weatherLayers";

export function useMapLayers(
  filters: Filters,
  background: boolean,
  target?: string,
  archived = false,
  shared: SharedLayers = {},
  cover: boolean | "catalogue" = false,
  scope?: "nearby" | CityWeatherLayers,
  stormReading?: LiveStorm | null,
  visit?: {
    inspectingQuake?: boolean;
    layers?: Partial<MapLayers>;
    change: (layer: MapLayer, on: boolean) => void;
  },
) {
  const storm = stormReading?.overlay;
  const endedStorm = !!stormReading?.storm.ended;
  const followingStorm = !!storm;
  const overrides = visit?.layers;
  const nearby = scope === "nearby";
  const cityLayers = nearby ? undefined : scope;
  const suspended = !!cover;
  const catalogue = cover === "catalogue";
  const [catalogueSettled, setCatalogueSettled] = useState(catalogue);
  useEffect(() => {
    if (!catalogue) {
      setCatalogueSettled(false);
      return;
    }
    const timer = window.setTimeout(() => setCatalogueSettled(true), 280);
    return () => window.clearTimeout(timer);
  }, [catalogue]);
  const fading = catalogue && !catalogueSettled && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [choices, setChoices] = useState(() => {
    const saved = readMapLayerPreferences(stored("mapLayers"));
    return { saved, shown: withTargetLayer(shared.layers ?? { ...defaultMapLayers, ...saved }, target) };
  });
  const { shown } = choices;
  const [isolated, setIsolated] = useState<MapLayer | null>(null);
  const enabled = useMemo(
    () =>
      cityLayers
        ? { ...isolateLayer(shown, "radar"), ...cityLayers }
        : isolateLayer(
            overrides ? { ...shown, ...overrides } : shown,
            nearby ? "earthquakes" : archived ? null : isolated,
          ),
    [shown, archived, isolated, cityLayers, nearby, overrides],
  );
  const [rewind, setRewind] = useState<{
    point: NonNullable<SharedLayers["radarPlace"]>;
    reveal?: RadarReveal;
  } | null>(() => (shared.radarPlace ? { point: shared.radarPlace } : null));
  function openRewind(point: NonNullable<SharedLayers["radarPlace"]>, target?: RadarReveal["target"]) {
    const reveal: RadarReveal | undefined = target && {
      target,
      finish: () => {
        setRewind((current) => (current?.reveal === reveal ? { point } : current));
      },
    };
    setRewind(reveal ? { point, reveal } : { point });
  }
  const [radarView, updateRadar] = useState<RadarView | null>(null);
  const retained = useRef<Partial<Record<WeatherLayerId, ObservationFrame>>>({});
  const [weather, setWeather] = useState<Partial<Record<WeatherLayerId, WeatherLayerView>>>({});
  const [inspector, inspect] = useState<MapLayer | null>(() =>
    archived || target?.startsWith("quake:") ? "earthquakes" : null,
  );
  const [savedTimes, setSelectedTimes] = useState<LayerTimes>(
    () => shared.layerTimes ?? { ...latestLayerTimes },
  );
  const selectedTimes = cityLayers ? latestLayerTimes : savedTimes;
  const selectTime = useCallback((id: PlaybackLayer, at: number | null) => {
    setSelectedTimes((previous) => ({ ...previous, [id]: at }));
  }, []);
  const active = (background || suspended) && !archived;
  const visible = useMemo(
    () =>
      suspended
        ? (Object.fromEntries(Object.keys(enabled).map((id) => [id, false])) as typeof enabled)
        : followingStorm
          ? isolateLayer(enabled, endedStorm ? "cyclones" : "radar")
          : enabled,
    [enabled, suspended, followingStorm, endedStorm],
  );
  const rendered = fading ? enabled : visible;
  useEffect(() => {
    if (archived) setIsolated(null);
  }, [archived]);
  const updateWeather = useCallback((id: WeatherLayerId, view: WeatherLayerView | null) => {
    setWeather((previous) => {
      const next = { ...previous };
      if (view) next[id] = view;
      else delete next[id];
      return next;
    });
  }, []);
  const radarActive = (enabled.radar || followingStorm) && active && !endedStorm;
  useEffect(() => {
    if (!radarActive) updateRadar(null);
    if (!scope && (archived || !enabled.radar)) setRewind(null);
  }, [radarActive, archived, enabled.radar, scope]);
  const radar = useMemo<RadarLayerView | null>(
    () =>
      radarActive
        ? {
            kind: "radar-layer",
            region: "world",
            image: radarView?.image ?? null,
            at: radarView?.at,
            detailScan: radarView?.detailScan,
            reveal: cityLayers || followingStorm ? undefined : rewind?.reveal,
          }
        : null,
    [radarActive, radarView, rewind?.reveal, cityLayers, followingStorm],
  );
  const latest = useRef(choices);
  const change = useCallback((layer: MapLayer, on: boolean) => {
    setIsolated(null);
    const next = {
      saved: { ...latest.current.saved, [layer]: on },
      shown: { ...latest.current.shown, [layer]: on },
    };
    latest.current = next;
    store("mapLayers", JSON.stringify(next.saved));
    setChoices(next);
  }, []);
  const globeFilters = useMemo(
    () => (rendered.earthquakes ? filters : { ...filters, sources: new Set<"usgs" | "emsc">() }),
    [filters, rendered.earthquakes],
  );
  const radarCaption =
    suspended || radar?.at === undefined ? null : `Weather data by RainViewer · radar ${layerTime(radar.at)}`;
  const wind = active && enabled.wind ? weather.wind : undefined;
  const lightning = active && enabled.lightning ? weather.lightning : undefined;
  const observation = useMemo(
    () => weatherOverlay(wind?.frame, lightning?.frame),
    [wind?.frame, lightning?.frame],
  );
  const subject =
    scope || followingStorm
      ? null
      : emphasisLayer(visit?.inspectingQuake ? "earthquakes" : rewind ? "radar" : inspector);
  const emphasis = active && subject && enabled[subject] ? subject : null;
  const chosen = (Object.keys(visible) as MapLayer[]).filter((id) => visible[id]);
  const focus = inspector ?? (chosen.length === 1 ? chosen[0] : null);
  const reading =
    !scope && !storm && (focus === "wind" || focus === "lightning" || focus === "aurora") && visible[focus]
      ? focus
      : undefined;
  const presentation = useMemo<MapLayerPresentation | null>(
    () =>
      catalogue
        ? {
            kind: "map-layers",
            radar: fading ? radar : null,
            observation: fading ? observation : null,
            emphasis: "catalogue",
          }
        : !suspended && (active || radar || observation || emphasis || storm)
          ? { kind: "map-layers", radar, observation, emphasis, reading, storm: storm ?? undefined }
          : null,
    [catalogue, fading, radar, observation, suspended, emphasis, storm, active, reading],
  );
  const compose = useMemo(() => composeMapLayers(presentation), [presentation]);
  const feeds: FeedRow[] = [
    {
      id: "radar",
      label: "RainViewer storm radar",
      state: radarActive ? (radarView?.feed?.state ?? "pending") : "off",
      lastCheck: radarActive ? radarView?.feed?.lastCheck : undefined,
      message: radarActive ? radarView?.feed?.message : enabled.radar ? "Paused in this view" : undefined,
    },
    ...Object.entries(weatherLayers).map(([key, meta]) => {
      const id = key as WeatherLayerId;
      const running = active && enabled[id];
      return {
        id,
        label: meta.source,
        state: running ? (weather[id]?.feed.state ?? "pending") : "off",
        lastCheck: running ? weather[id]?.feed.lastCheck : undefined,
        message: running ? weather[id]?.feed.message : enabled[id] ? "Paused in this view" : undefined,
      } satisfies FeedRow;
    }),
  ];
  return {
    followingStorm,
    enabled,
    visible,
    rendered,
    suspended,
    inspector,
    inspect,
    isolated: archived ? null : isolated,
    isolate(layer: MapLayer | null) {
      setIsolated(layer);
    },
    change(layer: MapLayer, on: boolean) {
      if (overrides?.[layer] !== undefined) {
        setIsolated(null);
        visit?.change(layer, on);
      } else change(layer, on);
    },
    retained: retained.current,
    holdReadings() {
      if (enabled.radar && radarView) holdRadarScan(radarView);
      const times = { ...selectedTimes };
      for (const key of playbackLayers) {
        if (!enabled[key]) continue;
        const at =
          key === "radar" ? (radarView?.selectedAt ?? times.radar ?? radar?.at) : weather[key]?.frame?.at;
        if (at !== undefined) times[key] = at;
        if (key !== "radar" && weather[key]?.frame) retained.current[key] = weather[key].frame;
      }
      setSelectedTimes(times);
    },
    captureReading: () => ({ inspector, isolated, selectedTimes: savedTimes, rewind: rewind?.point }),
    restoreReading(saved: {
      inspector: MapLayer | null;
      isolated: MapLayer | null;
      selectedTimes: LayerTimes;
      rewind?: NonNullable<SharedLayers["radarPlace"]> | undefined;
    }) {
      inspect(saved.inspector);
      setIsolated(saved.isolated);
      setSelectedTimes(saved.selectedTimes);
      setRewind(saved.rewind ? { point: saved.rewind } : null);
    },
    globeFilters,
    radar,
    rewindPoint: scope ? undefined : rewind?.point,
    openRewind,
    closeRewind: () => setRewind(null),
    canRewind: radarView?.canRewind,
    updateRadar,
    active,
    selectedTimes,
    radarAt: radarView?.selectedAt ?? selectedTimes.radar ?? undefined,
    selectTime,
    updateWeather,
    presentation,
    weather,
    compose,
    feeds,
    captureNote: (inspection: string | null) =>
      [
        active && !suspended
          ? `Layers: ${
              (Object.keys(enabled) as MapLayer[])
                .filter((id) => enabled[id])
                .map((id) => mapLayerNames[id])
                .join(", ") || "all off"
            }`
          : null,
        radarCaption,
        ...(["wind", "lightning"] as const).flatMap((id) =>
          active && !suspended && enabled[id]
            ? [
                `${weatherLayers[id].source} · ${weather[id]?.frame ? `${layerTime(weather[id]!.frame!.at)}${weather[id]?.lastAvailable ? " · last available" : ""}` : weather[id]?.feed.state === "failed" ? "unavailable" : "no recent data"}`,
              ]
            : [],
        ),
        suspended ? null : inspection,
      ]
        .filter(Boolean)
        .join(" · ") || null,
    canCapture:
      suspended ||
      ((!radar || (!!radar.image && radarView?.at === radarView?.selectedAt)) &&
        (!active ||
          (["wind", "lightning"] as const).every(
            (id) =>
              !enabled[id] ||
              (!!weather[id] && (weather[id]!.feed.state !== "pending" || !!weather[id]!.frame)),
          ))),
  };
}
