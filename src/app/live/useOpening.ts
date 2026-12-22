import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Filters } from "../../data/types";
import { decode, type Permalink } from "../permalink";
import type { ObservatoryProps } from "../observatoryProps";
import type { HazardLayers } from "../useHazardLayers";
import { useStoredFlag } from "../useStored";
import { makeMoment, snapshotMoment, type LiveMoment } from "./moment";
import { auroraHighlight, stormHighlight, featuredMoment } from "./highlights";
import { earthToday, type Edition } from "./edition";
import type { SharedLive } from "./snapshot";

import type { Route } from "./paths/links";
export type InitialEntry = OpeningEntry | { route: Route };
export type OpeningEntry = SharedLive | Edition;

export function useInitialView(entry: InitialEntry | null) {
  return useMemo<Partial<Permalink>>(
    () => (entry ? { presentation: "observe" } : decode(window.location.hash)),
    [entry],
  );
}

export function useOpening(shared: Partial<Permalink>, landing: boolean, entry: InitialEntry | null) {
  const [enabled, setEnabled] = useStoredFlag(
    "liveOpening",
    true,
    entry ? true : Object.keys(shared).length ? false : undefined,
  );
  const [arrival, setArrival] = useState(entry);
  const active = landing && enabled;
  useLayoutEffect(() => {
    if (!active) setArrival(null);
  }, [active]);
  const featured = active && (arrival ? ("shared" as const) : true);
  return { active, enabled, setEnabled, featured, arrival, clear: () => setArrival(null) };
}

const hidden: Filters = { minMagnitude: 0, windowMs: 0, sources: new Set() };
const marks: never[] = [];

export function useLiveMoment(
  opening: ReturnType<typeof useOpening>,
  visible: boolean,
  { discoveries: { quake, now }, reports, aurora }: ObservatoryProps,
  answered: HazardLayers["answered"],
) {
  const active = opening.active && visible;
  const drawerReturn = useRef<{
    panel: "stories" | "saved" | "menu";
    tab: number;
    scroll: number;
    focus: string;
    query: string;
    topic: string;
  } | null>(null);
  const [displayTime, setDisplayTime] = useState<number | null>(null);
  const [saved, setSaved] = useState<OpeningEntry | null>(null);
  const [held, setHeld] = useState<LiveMoment | null>(null);
  const arrival = saved ?? opening.arrival;
  const [daily, setDaily] = useState<{ edition: Edition; index: number } | null>(() =>
    arrival && "stories" in arrival ? { edition: arrival, index: -1 } : null,
  );
  const [chosen, setChosen] = useState<LiveMoment | null>(null);
  const incoming = useMemo(
    () => (arrival && "snapshot" in arrival ? snapshotMoment(arrival.snapshot) : null),
    [arrival],
  );
  const { archived, cyclones } = reports;
  const { forecastAt, routes } = aurora;
  const choices = useMemo(() => {
    if (!active) return [];
    const readings = [makeMoment({ quake, now })];
    if (archived) return readings;
    const sky = answered.aurora === "ok" && auroraHighlight(forecastAt, routes[0]?.focus);
    const storm = answered.cyclones === "ok" && stormHighlight(cyclones, now);
    if (sky) readings.push(snapshotMoment(sky));
    if (storm) readings.push(snapshotMoment(storm));
    return readings;
  }, [active, quake, now, archived, cyclones, answered, forecastAt, routes]);
  useLayoutEffect(() => {
    if (!active) {
      setHeld(null);
      setSaved(null);
      setChosen(null);
      setDaily(null);
    }
  }, [active]);
  const moment = active ? (incoming ?? chosen ?? held ?? featuredMoment(choices, now)) : null;
  function choose(next: LiveMoment | null) {
    opening.clear();
    setSaved(null);
    setHeld(null);
    setChosen(next);
  }
  return {
    moment,
    setDisplayTime,
    choices,
    choose,
    today: daily,
    drawerReturn,
    saved: !!saved,
    frozen: !!arrival,
    route: arrival && "route" in arrival ? arrival.route : null,
    restoreEntry: (entry: OpeningEntry) => {
      choose(null);
      setSaved(entry);
      setDaily("stories" in entry ? { edition: entry, index: -1 } : null);
    },
    openToday: () => {
      choose(null);
      setDaily({ edition: earthToday(now, choices), index: -1 });
    },
    visit: useCallback((index: number) => setDaily((current) => current && { ...current, index }), []),
    closeToday: () => {
      setDaily(null);
      choose(null);
      requestAnimationFrame(() => document.getElementById("today-entry")?.focus({ preventScroll: true }));
    },
    viewKey: daily
      ? "today"
      : saved && "snapshot" in saved
        ? "saved-" + saved.snapshot.at + "-" + saved.index + "-" + saved.snapshot.kind
        : incoming
          ? "shared"
          : (chosen?.snapshot.kind ?? "latest"),
    shared: !!incoming,
    startIndex: arrival && "index" in arrival ? arrival.index : 0,
    full: () => opening.setEnabled(false),
    hold: useCallback(() => setHeld(moment), [moment]),
    release: useCallback(() => setHeld(null), []),
    scene: moment
      ? {
          moment: daily
            ? (daily.edition.stories[daily.index]?.at ?? daily.edition.at)
            : (displayTime ?? moment.at),
          filters: hidden,
          marks,
          selected: null,
          section: null,
          focus: null,
          inspection: null,
          placePin: null,
          aurora: null,
          globePresentation: "featured" as const,
          rotateLanding: false,
          flat: false,
        }
      : {},
  };
}
