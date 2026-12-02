import { useEffect } from "react";
import scan from "../../sources/observations/archive-assets/smoke-3.webp";
import { newYorkSmoke, smokeOpening, smokeTrigger } from "../../sources/observations/smokeRecord";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import "./city-smoke.css";

export function CitySmokeLink() {
  const navigation = useStoryNavigation();
  useEffect(() => {
    void Promise.all([
      import("../observations/ObservationDeck"),
      import("../../sources/observations/archive"),
    ]).catch(() => {});
  }, []);
  if (!navigation) return null;
  return (
    <button
      id={smokeTrigger}
      className="city-smoke-link"
      type="button"
      disabled={!!navigation.unavailable("smoke")}
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        const moment = { id: "smoke", choice: newYorkSmoke.id, at: smokeOpening, map: navigation.previewMap };
        navigation.resume({ id: "smoke", seen: Date.now(), position: { moment } }, smokeTrigger);
      }}
    >
      <img src={scan} width="88" height="60" alt="" decoding="async" />
      <span>
        <strong>See the smoke over New York</strong>
        <small>GOES-16 · 7 June 2023</small>
      </span>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    </button>
  );
}
