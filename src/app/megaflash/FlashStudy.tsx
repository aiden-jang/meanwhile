import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { ReplayProps } from "../observations/RecordedReplay";
import { StoryProjection } from "../observations/StoryProjection";
import { unfoldFlashPins } from "./flashPrintPins";
import { flashGeography, flashStart } from "./flashGlobe";
import { flashWindows, seconds, windowAtStep } from "./flashReadings";
import { BIN, DURATION, FINAL_STEP, overview, scan, stepAt, trace } from "./flashTimeline";
import "./flash-study.css";

// The shared regional lens starts when arrival is registered. Playback waits for the settled projection.
const registerArrival = () => {};
const motion = "(prefers-reduced-motion: reduce)";
const high = Math.max(...flashWindows.map(({ count }) => count));
const traceMarks = trace.map(([elapsed, lon, lat]) => ({
  elapsed,
  lon,
  lat,
  lift: 0.014,
  size: 5.5,
  color: 0xc2a8ee,
}));
const { frame: baseFrame } = flashGeography({ at: 0, camera: overview }, "inspect", false);
const stormFrame = {
  paths: baseFrame.paths!,
  marks: traceMarks,
  raster: { ...baseFrame.raster!, opacity: 0.96 },
  pathOpacity: 0.42,
};
const cities = [
  { name: "Dallas", lon: -96.797, lat: 32.777, side: "west" },
  { name: "Kansas City", lon: -94.579, lat: 39.1, side: "east" },
] as const;
const studyLens = { globe: 2.45, map: 5.25 };
const narrowLens = { globe: 12.4, map: 9.5 };
const shortLens = { globe: 6.15, map: 7.1 };
function screenFormat() {
  if (!matchMedia("(max-aspect-ratio: 1/1)").matches) return "wide";
  return window.innerHeight < 735 ? "short" : "tall";
}
const wideView = { lon: -96.8, lat: 35.2, zoom: 2.15 };
const narrowView = { lon: -94.91, lat: 35.55, zoom: 2.15 };

export function FlashStudy({
  image,
  map,
  onMap,
  onView,
  back,
  initialWindow,
  backLabel = "Back to reading",
}: Pick<ReplayProps, "map" | "onMap" | "onView"> & {
  image: HTMLImageElement | null | undefined;
  back: () => void;
  initialWindow?: number | undefined;
  backLabel?: string | undefined;
}) {
  const surface = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (initialWindow !== undefined && surface.current)
      return unfoldFlashPins(surface.current, initialWindow);
  }, [initialWindow]);
  const [format, setFormat] = useState(screenFormat);
  const [playing, setPlaying] = useState(() => initialWindow === undefined && !matchMedia(motion).matches);
  const [ready, setReady] = useState(false);
  const [elapsed, setElapsed] = useState((initialWindow ?? 0) * BIN);
  const [inspecting, setInspecting] = useState(initialWindow !== undefined);
  const clock = useRef(elapsed);
  const backButton = useRef<HTMLButtonElement>(null);
  const group = Math.min(FINAL_STEP - 1, stepAt(elapsed));
  const sample = windowAtStep(group);
  const complete = elapsed >= DURATION;
  const arrived = useCallback(() => setReady(true), []);
  const comparisonFrame = useMemo(() => ({ map, onReady: arrived }), [map, arrived]);
  const target = format === "wide" ? wideView : narrowView;
  const lens = format === "wide" ? studyLens : format === "short" ? shortLens : narrowLens;
  const waiting = image === undefined || !ready;

  useLayoutEffect(() => {
    backButton.current?.focus({ preventScroll: true });
    const size = () => setFormat(screenFormat());
    window.addEventListener("resize", size);
    return () => window.removeEventListener("resize", size);
  }, []);

  useEffect(() => {
    const preference = matchMedia(motion);
    const stop = () => {
      if (document.hidden || preference.matches) setPlaying(false);
    };
    preference.addEventListener("change", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      preference.removeEventListener("change", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, []);

  const start = sample.start;
  const end = sample.end;
  useLayoutEffect(() => {
    onView({
      kind: "observation",
      surfaceKey: "megaflash",
      cameraKey: "optical-study",
      target,
      lens,
      image: image ?? null,
      showPlateBoundaries: false,
      arrive: registerArrival,
      comparisonFrame,
      frame: {
        ...stormFrame,
        at: flashStart + (complete ? DURATION : start),
        // Samples were digitised from a figure. Its colours resolve approximate quarter-seconds.
        ...(!complete && { markWindow: { from: start, to: end - 0.001, showAhead: inspecting } }),
      },
    });
  }, [onView, target, lens, image, start, end, inspecting, complete, comparisonFrame]);

  useEffect(() => {
    if (!playing || waiting) return;
    const origin = performance.now() - clock.current;
    let frame = 0;
    let lastDraw = -Infinity;
    function tick(now: number) {
      const at = Math.max(0, Math.min(DURATION, now - origin));
      clock.current = at;
      if (at === DURATION || now - lastDraw >= 30) {
        lastDraw = now;
        setElapsed(at);
      }
      if (at < DURATION) frame = requestAnimationFrame(tick);
      else setPlaying(false);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, waiting]);

  function seek(index: number) {
    const at = Math.min(DURATION, index * BIN);
    clock.current = at;
    setInspecting(true);
    setPlaying(false);
    setElapsed(at);
  }
  function toggle() {
    if (complete) {
      clock.current = 0;
      setElapsed(0);
    }
    if (!playing) setInspecting(false);
    setPlaying(!playing);
  }

  return (
    <section ref={surface} className="flash-study" data-field-study="" aria-label="Megaflash optical study">
      <div className="flash-study-tools">
        <button ref={backButton} type="button" className="flash-study-return" onClick={back}>
          <svg width="17" height="14" viewBox="0 0 17 14" aria-hidden="true">
            <path d="m7.5 1-6 6 6 6M2 7h14" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          {backLabel}
        </button>
        <StoryProjection map={map} onMap={onMap} />
      </div>
      <header className="flash-study-title" data-world-inset="">
        <h2>Megaflash</h2>
        <p>
          Southern Plains <span>22 October 2017</span>
        </p>
      </header>
      {cities.map((city) => (
        <span
          key={city.name}
          className="flash-study-city"
          data-city={city.name}
          data-side={city.side}
          data-observation-anchor=""
          data-compact-anchor=""
          data-anchor-radius="1.014"
          data-lon={city.lon}
          data-lat={city.lat}
        >
          <i aria-hidden="true" />
          <b>{city.name}</b>
        </span>
      ))}
      <div className="flash-study-infrared">
        GOES-16 <span> / </span>{" "}
        {image
          ? `Infrared · ${scan.slice(11, 16)} UTC`
          : image === null
            ? "Infrared unavailable"
            : "Loading infrared"}
      </div>
      <section className="flash-study-desk" aria-label="Optical trace playback">
        <div className="flash-study-clock">
          <span>{complete ? "Full flash" : inspecting ? "Window start" : "After first light"}</span>
          <output aria-live="off">
            {seconds(elapsed)}
            <small> s</small>
          </output>
        </div>
        <div className="flash-study-plot">
          <div className="flash-study-plot-label">
            <h3>Optical trace</h3>
            <span>
              {complete
                ? `${trace.length.toLocaleString("en-US")} samples`
                : `${sample.count} samples · ${seconds(start)}–${seconds(end)} s`}
            </span>
          </div>
          <div
            className="flash-study-range"
            style={{ "--flash-progress": `${(100 * elapsed) / DURATION}%` } as CSSProperties}
          >
            <svg viewBox="0 0 300 46" preserveAspectRatio="none" aria-hidden="true">
              {flashWindows.map(({ start, count }, i) => {
                const height = 3 + (count / high) * 39;
                return (
                  <rect
                    key={start}
                    x={(300 * start) / DURATION + 0.5}
                    y={44 - height}
                    width={(300 * (windowAtStep(i).end - start)) / DURATION - 1.1}
                    height={height}
                    data-past={complete || i < group || undefined}
                    data-now={(!complete && i === group) || undefined}
                  />
                );
              })}
            </svg>
            <i className="flash-study-needle" aria-hidden="true" />
            <input
              type="range"
              min={0}
              max={FINAL_STEP}
              step="1"
              value={complete ? FINAL_STEP : group}
              aria-label="Inspect optical windows"
              aria-valuetext={
                complete
                  ? "Full flash, 7.39 seconds"
                  : `${seconds(start)} to ${seconds(end)} seconds, ${sample.count} trace samples`
              }
              onChange={(e) => seek(e.currentTarget.valueAsNumber)}
            />
          </div>
          <div className="flash-study-axis">
            <span>0 s</span>
            <span>Drag to inspect · ≈0.25 s windows</span>
            <span>7.39 s</span>
          </div>
        </div>
        <button
          type="button"
          className="flash-study-play"
          onClick={toggle}
          aria-label={
            playing ? "Pause optical playback" : complete ? "Replay optical trace" : "Play optical trace"
          }
        >
          <svg width="13" height="14" viewBox="0 0 13 14" aria-hidden="true">
            <path fill="currentColor" d={playing ? "M1 1h4v12H1zm7 0h4v12H8z" : "M2 1l10 6-10 6z"} />
          </svg>
          {playing ? "Pause" : complete ? "Replay" : "Play"}
          <small>1×</small>
        </button>
      </section>
    </section>
  );
}
