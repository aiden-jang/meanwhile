import { useEffect, useLayoutEffect, useRef } from "react";
import { Wordmark } from "../Wordmark";
import { useStoryNavigation } from "../journeys/StoryNavigation";

import type { LiveProps } from "./LiveLanding";
import type { LiveShelf } from "./useLiveShelf";
import type { useEarthPins } from "../elsewhere/places/useEarthPins";
import { MyEarth } from "./MyEarth";
import { Replay } from "./Replay";
import "./earth-view.css";

export type View = import("./paths/links").Route | "home" | "earth" | "replay" | "stories" | "menu" | "saved";
export type EarthProps = { live: LiveProps; go: (view: View) => void };
export function EarthView({
  live,
  go,
  replay,
  shelf,
  pins,
}: EarthProps & { pins: ReturnType<typeof useEarthPins>; replay: boolean; shelf: LiveShelf }) {
  const nav = useStoryNavigation();
  const home = () => go("home");
  const heading = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    heading.current?.closest(".zones")?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) go("home");
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go]);
  return (
    <section
      className="live-opening earth-view"
      data-replay={replay || undefined}
      id="observatory-intro"
      aria-label={replay ? "Earth in motion" : "My Earth"}
      tabIndex={-1}
      ref={heading}
    >
      <header className="live-head">
        <Wordmark onHome={home} />
        <nav aria-label="Observatory">
          <button onClick={home}>Live</button>
          <button onClick={(e) => nav?.explore(e.currentTarget)}>Explore</button>
          <button id="live-stories" onClick={() => go("stories")}>
            Stories
          </button>
          <button id="live-more" className="live-menu" aria-label="More options" onClick={() => go("menu")}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 8h18M3 16h18" />
            </svg>
          </button>
        </nav>
      </header>
      {replay ? <Replay live={live} go={go} shelf={shelf} /> : <MyEarth pins={pins} live={live} go={go} />}
    </section>
  );
}
