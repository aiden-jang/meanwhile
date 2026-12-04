import { useCallback, useRef, useState } from "react";
import type { VisitPosition } from "./visitor/library";
import type { TonightView } from "../geo/tonight";
import type { TonightPresentation } from "../globe/scenePresentation";
import type { StoryMoment } from "./observations/storyMoment";
import { isSkyStory, skyPosition, skyStoryMoment } from "./tonight/skyMoment";

type Entry = {
  mode: "sky" | "meteors" | "moonfall";
  returnSky?: TonightView | null;
  revision: number;
  position?: VisitPosition["sky"];
  nightfall?: boolean;
};

export function useSkyView(city: string, before: () => void, story?: StoryMoment) {
  const id = story?.id;
  const linked = isSkyStory(id) ? story : undefined;
  const [view, setView] = useState<TonightPresentation | "opening" | null>(() => (linked ? "opening" : null));
  const [entry, setEntry] = useState<Entry>(() => ({
    mode: isSkyStory(id) ? id : "sky",
    revision: 0,
    position: linked?.sky,
  }));
  const [orbit, setOrbit] = useState(() => !!linked?.sky?.orbit);
  const memory = useRef<TonightView | null>(null);
  const update = useCallback((next: TonightPresentation) => {
    // A meteor shower’s selected date must not overwrite the saved general-sky moment.
    if (!next.moonfall && !next.lunarDeparture && !next.radiantTrail) memory.current = next;
    setView((active) => (active === null ? null : next));
  }, []);
  const capture = () => {
    if (view === null || view === "opening") return { view, entry, orbit };
    const { moonfall, ...sky } = view;
    void moonfall;
    return {
      view: sky,
      orbit,
      entry: {
        ...entry,
        ...(view.radiantTrail ? { mode: "meteors" as const, returnSky: memory.current } : {}),
        position: {
          ...skyPosition(view, false, orbit),
          ...(entry.position?.direct && { direct: true as const }),
        },
      },
    };
  };
  return {
    view,
    entry,
    orbit,
    setOrbit,
    historyKey(lunar: boolean, map: boolean) {
      if (lunar) return "moonfall";
      if (view && view !== "opening" && view.radiantTrail && (map || orbit)) return "radiant-earth";
      return entry.position?.direct && (map || orbit) ? "sky-reference" : entry.mode;
    },
    setView,
    update,
    handoff(next: TonightPresentation) {
      before();
      update(next);
    },
    capture,
    moment(map: boolean) {
      if (view === "opening" && isSkyStory(entry.mode))
        return entry.position
          ? skyStoryMoment(entry.mode, entry.position)
          : { id: entry.mode, map: entry.mode === "sky" && map, city };
      if (!view || view === "opening") return undefined;
      return skyStoryMoment(
        view.lunarDeparture || view.moonfall ? "moonfall" : view.radiantTrail ? "meteors" : "sky",
        skyPosition(view, map, orbit),
      );
    },
    restore(saved: ReturnType<typeof capture>) {
      setView(saved.view);
      setOrbit(saved.orbit);
      setEntry({ ...saved.entry, revision: entry.revision + 1 });
    },
    open(
      mode: Entry["mode"] = "sky",
      resume?: VisitPosition["sky"] | null,
      nightfall = false,
      origin?: TonightView | null,
    ) {
      setOrbit(!!resume?.orbit);
      const previous = memory.current;
      setEntry((last) => ({
        mode,
        revision: last.revision + 1,
        ...(nightfall && { nightfall }),
        position:
          resume ??
          (resume === undefined && previous?.city.name === city
            ? skyPosition(previous, false, false)
            : undefined),
      }));
      setView(origin ?? "opening");
    },
  };
}

export function skyReference(sky: TonightPresentation): TonightPresentation {
  return {
    ...sky,
    earthReference: true,
    reference: sky.reference ?? { lon: sky.city.lon, lat: sky.city.lat, zoom: sky.shower ? 1.05 : 1.35 },
  };
}
