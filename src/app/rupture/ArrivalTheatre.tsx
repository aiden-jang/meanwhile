import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { StoryProjection } from "../observations/StoryProjection";
import type { ReplayProps } from "../observations/RecordedReplay";
import { WaveStationLabels } from "./WaveStationLabels";
import type { WavePin } from "./RecordedWaves";
import { origin, reached, timeAt, waves, waveTime } from "./waveRecordings";
import { stationInkFrame } from "./stationInk";
import "./arrival-theatre.css";

const pair = [waves[0]!, waves[1]!] as const;
const end = 360;
const speed = 24;
const delay = waveTime(pair[1].first! - pair[0].first!);
const reduce = "(prefers-reduced-motion: reduce)";

function portraitViewport() {
  return window.innerWidth < 750 && window.innerHeight > window.innerWidth;
}

function framing(map: boolean, portrait: boolean) {
  return {
    lon: portrait ? 137.5 : 139,
    lat: portrait ? 31 : 30.5,
    zoom: portrait ? (map ? 1.28 : 1.92) : map ? 2.45 : 2.25,
  };
}

export function ArrivalTheatre({
  map,
  onMap,
  onView,
  back,
}: Pick<ReplayProps, "map" | "onMap" | "onView"> & { back: () => void }) {
  const [playing, setPlaying] = useState(() => !matchMedia(reduce).matches);
  const [seconds, setSeconds] = useState(0);
  const [portrait, setPortrait] = useState(portraitViewport);
  const backButton = useRef<HTMLButtonElement>(null);
  const playhead = useRef(0);
  const seek = useCallback((time: number) => {
    setPlaying(false);
    playhead.current = Math.max(0, Math.min(end, Math.round(time)));
    setSeconds(playhead.current);
  }, []);

  useLayoutEffect(() => {
    backButton.current?.focus({ preventScroll: true });
    const resize = () => setPortrait(portraitViewport());
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    const preference = matchMedia(reduce);
    const stop = () => {
      if (document.hidden || preference.matches) setPlaying(false);
    };
    document.addEventListener("visibilitychange", stop);
    preference.addEventListener("change", stop);
    return () => {
      document.removeEventListener("visibilitychange", stop);
      preference.removeEventListener("change", stop);
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    let previous = performance.now() + (playhead.current === 0 ? 650 : 0);
    function tick(now: number) {
      if (now > previous) {
        playhead.current = Math.min(end, playhead.current + (Math.min(100, now - previous) * speed) / 1000);
        previous = now;
        setSeconds(Math.floor(playhead.current));
      }
      if (playhead.current < end) id = requestAnimationFrame(tick);
      else setPlaying(false);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing]);

  const pins = useMemo<WavePin[]>(
    () =>
      pair.map((station, i) => ({
        id: station.id,
        name: station.name,
        lon: station.lon,
        lat: station.lat,
        slot: i ? "second" : "first",
        reached: reached(station, seconds),
        active: false,
        onset: station.onset,
        time: timeAt(station.first!),
        side: "left",
        action: "Jump to " + station.shortName + " onset",
        activate: () => seek(station.first!),
      })),
    [seconds, seek],
  );
  const target = useMemo(() => framing(map, portrait), [map, portrait]);
  useLayoutEffect(() => {
    onView({
      kind: "observation",
      cameraKey: "tohoku-arrivals",
      showPlateBoundaries: false,
      image: null,
      target,
      frame: { at: origin + seconds * 1000, ...stationInkFrame(pair, seconds) },
    });
  }, [onView, seconds, target]);

  const pausedAtEnd = seconds === end && !playing;
  function toggle() {
    if (pausedAtEnd) {
      playhead.current = 0;
      setSeconds(0);
    }
    setPlaying((was) => !was);
  }
  return (
    <section className="arrival-theatre" aria-label="Tōhoku station arrivals">
      <div className="arrival-theatre-tools">
        <button type="button" ref={backButton} className="arrival-return" onClick={back}>
          <svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true">
            <path d="m7 1-6 6 6 6M1 7h14" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          Back to reading
        </button>
        <StoryProjection map={map} onMap={onMap} />
      </div>
      <header className="arrival-theatre-title">
        <h2>Tōhoku</h2>
        <p>
          The first six minutes <span>11 March 2011</span>
        </p>
      </header>
      <WaveStationLabels pins={pins} interactive field seconds={seconds} />
      <section className="arrival-desk" aria-label="Arrival playback">
        <div className="arrival-desk-clock">
          <span>Time after rupture</span>
          <output>{waveTime(seconds)}</output>
          <time>{timeAt(seconds)}</time>
        </div>
        <div>
          <div className="arrival-tape-top">
            <span>Vertical ground motion</span>
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause arrivals" : pausedAtEnd ? "Replay arrivals" : "Play arrivals"}
            >
              <svg width="11" height="13" viewBox="0 0 11 13" aria-hidden="true">
                <path fill="currentColor" d={playing ? "M1 1h3v11H1zm6 0h3v11H7z" : "M1 1l9 5.5L1 12z"} />
              </svg>
              {playing ? "Pause" : pausedAtEnd ? "Replay" : "Play"} <small>24×</small>
            </button>
          </div>
          <div
            className="arrival-tape-track"
            style={{ "--progress": (100 * seconds) / end + "%" } as CSSProperties}
          >
            <div className="arrival-graduations" aria-hidden="true">
              {Array.from({ length: 37 }, (_, i) => (
                <i key={i} data-minute={i % 6 === 0 || undefined} />
              ))}
            </div>
            {pair.map((station) => (
              <span
                key={station.id}
                aria-hidden="true"
                className="arrival-pick-mark"
                data-reached={reached(station, seconds) || undefined}
                style={{ left: (100 * station.first!) / end + "%" }}
              />
            ))}
            <b className="arrival-tape-needle" aria-hidden="true" />
            <input
              type="range"
              aria-label="Arrival time"
              min="0"
              max={end}
              step="1"
              value={seconds}
              aria-valuetext={waveTime(seconds) + " after rupture, " + timeAt(seconds)}
              onInput={(e) => seek(e.currentTarget.valueAsNumber)}
            />
          </div>
          <div className="arrival-tape-caption">
            <span>GSN · Traces scaled separately</span>
            <span>{seconds >= pair[1].first! ? delay + " apart" : "6 min"}</span>
          </div>
        </div>
      </section>
    </section>
  );
}
