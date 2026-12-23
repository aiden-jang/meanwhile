import type { LiveShelf } from "../useLiveShelf";
import { ViewShelf } from "./SaveView";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { EarthProps } from "../EarthView";
import { useEarthPins } from "../../elsewhere/places/useEarthPins";
import { reportAnalytics } from "../../../../analytics/browser";
import { Compare } from "./Compare";
import { planPath } from "../../../city/plan";
import { temporaryViewLocation } from "../../viewLocation";
import { Highlights } from "./Highlights";
import { Archive, Recap } from "./ArchiveViews";
import { Motion } from "./Motion";
import type { Route } from "./links";
import "./paths.css";
const counts = {
  pair: "pair_opened",
  tonight: "highlights_opened",
  week: "week_opened",
  archive: "history_opened",
  motion: "tour_controls_opened",
} as const;
export default function Paths({ live, go, route, shelf }: EarthProps & { route: Route; shelf: LiveShelf }) {
  const { favorites } = useEarthPins();
  const [now] = useState(() => Math.floor(Date.now() / 60000) * 60000);
  const root = useRef<HTMLElement>(null);
  const address = useRef<ReturnType<typeof temporaryViewLocation> | null>(null);
  useLayoutEffect(() => {
    return () => {
      address.current?.close();
      address.current = null;
    };
  }, [route.page]);
  const home = () => go("home");
  const first = (route.page === "pair" && route.city) || favorites[0]?.name || live.app.views.skyCity.name;
  const second = favorites.find((c) => c.name !== first)?.name ?? (first === "Seoul" ? "New York" : "Seoul");
  useLayoutEffect(() => {
    root.current?.focus({ preventScroll: true });
    root.current?.closest(".zones")?.scrollTo(0, 0);
    reportAnalytics({ name: counts[route.page] });
  }, [route.page]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("dialog[open]")) go("home");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go]);
  return (
    <ViewShelf.Provider value={shelf}>
      <section
        ref={root}
        id="observatory-intro"
        tabIndex={-1}
        className="earth-path"
        aria-label="Across time"
      >
        {route.page === "pair" && (
          <Compare
            initial={route.pair ?? { first, second, at: now }}
            home={home}
            tonight={(pair) => go({ page: "tonight", pair })}
          />
        )}
        {route.page === "tonight" && (
          <Highlights
            initial={route.pair?.first ?? route.city ?? live.app.views.skyCity.name}
            onPlan={(city, plan) => {
              address.current ??= temporaryViewLocation();
              address.current.show(planPath(city, plan));
            }}
            home={home}
            compare={(city) => {
              const pair = route.pair;
              if (!pair) return go({ page: "pair", city });
              go({
                page: "pair",
                pair: { ...pair, first: city, second: city === pair.second ? pair.first : pair.second },
              });
            }}
          />
        )}
        {route.page === "archive" && (
          <Archive initial={route.history} live={live} home={home} week={() => go({ page: "week" })} />
        )}
        {route.page === "week" && <Recap home={home} live={live} shared={route.week ?? null} />}
        {route.page === "motion" && <Motion live={live} home={home} />}
      </section>
    </ViewShelf.Provider>
  );
}
