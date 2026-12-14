import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { sceneProgress } from "../../film/filmTime";
import { drawVoyage } from "./drawVoyage";
import { clocks, remaining } from "./projection";
import day from "./voyDay.webp";
import night from "./voyNight.webp";
import air from "./voyFlight.webp";
import "./voyage.css";

type Props = { flight: boolean; phone: boolean; paused: boolean };
const motionQuery = "(prefers-reduced-motion: reduce)";
const distanceFormat = new Intl.NumberFormat("en-US");

function useVoyage(flight: boolean, paused: boolean) {
  const [p, setProgress] = useState(flight ? 0.38 : 0.443);
  const [playing, setPlaying] = useState(() => !matchMedia(motionQuery).matches);
  useEffect(() => {
    const preference = matchMedia(motionQuery);
    const stop = () => setPlaying(false);
    preference.addEventListener("change", stop);
    return () => preference.removeEventListener("change", stop);
  }, []);
  useEffect(() => {
    if (!playing || paused) return;
    const duration = flight ? 24000 : 38000;
    let frame = 0,
      last = 0;
    function animate(now: number) {
      if (now - last >= 33) {
        const step = Math.min(110, now - last) / duration;
        setProgress((position) => (flight ? Math.min(1, position + step) : (position + step) % 1));
        last = now;
      }
      frame = requestAnimationFrame(animate);
    }
    function resume() {
      cancelAnimationFrame(frame);
      if (!document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(animate);
      }
    }
    resume();
    document.addEventListener("visibilitychange", resume);
    return () => {
      document.removeEventListener("visibilitychange", resume);
      cancelAnimationFrame(frame);
    };
  }, [flight, paused, playing]);
  useEffect(() => {
    if (p === 1) setPlaying(false);
  }, [p]);
  function toggle() {
    if (p === 1) setProgress(0);
    setPlaying(!playing);
  }
  function seek(fraction: number) {
    setPlaying(false);
    setProgress(sceneProgress(fraction));
  }
  return { p, playing, seek, toggle };
}

function Globe({ phone, flight, p }: { phone: boolean; flight: boolean; p: number }) {
  const overlay = useRef<HTMLCanvasElement>(null);
  const [sunlit, setSunlit] = useState<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  useLayoutEffect(() => {
    const ctx = overlay.current?.getContext("2d");
    if (!ctx || (!flight && !sunlit)) return;
    const draw = () => drawVoyage(ctx, phone, p, flight ? null : sunlit);
    draw();
    if (document.fonts.status === "loaded") return;
    document.fonts.addEventListener("loadingdone", draw);
    return () => document.fonts.removeEventListener("loadingdone", draw);
  }, [flight, phone, p, sunlit]);
  if (failed)
    return (
      <p role="status" className="voy-error">
        Globe artwork unavailable
      </p>
    );
  return (
    <div className="voy-art" aria-hidden="true">
      <img alt="" src={flight ? air : night} onError={() => setFailed(true)} />
      {!flight && (
        <img
          hidden
          alt=""
          src={day}
          onLoad={(e) => setSunlit(e.currentTarget)}
          onError={() => setFailed(true)}
        />
      )}
      <canvas ref={overlay} width={1200} height={1200} className="voy-track" />
    </div>
  );
}

function Simulation({ phone, flight, paused }: Props) {
  const { p, playing, seek, toggle } = useVoyage(flight, paused);
  const stops = flight ? ["New York", "Arctic", "Tokyo"] : ["00:00", "06:00", "12:00", "18:00", "24:00"];
  const { utc, newYork, london } = clocks(p);
  const maximum = flight ? 1000 : 1440;
  const value = flight ? distanceFormat.format(remaining(p)) : utc;
  const unit = flight ? (p === 1 ? "km · Arrived" : "km remaining") : "UTC";
  const description = flight ? value + " " + unit : utc + " UTC, New York " + newYork + ", London " + london;
  const fill = 100 * p + "%";
  return (
    <section
      className={"voy-world" + (phone ? " voy-m" : "") + (flight ? " voy-flight" : "")}
      aria-label={flight ? "Simulated flight" : "Daylight simulation"}
    >
      <Globe phone={phone} flight={flight} p={p} />
      <div className="voy-scrim" />
      <div className="voy-copy">
        <div className="voy-meta">{flight ? "Great circle" : "March equinox"} &nbsp; / &nbsp; Simulation</div>
        <h2>
          {flight ? "New York" : "24 hours"}
          <br />
          {flight ? "to Tokyo" : "on Earth"}
        </h2>
        <p>
          {flight
            ? "Follow the shortest path between the two cities over the Arctic."
            : "Follow the line between night and day as it crosses the Atlantic."}
        </p>
      </div>
      <div className="voy-meter">
        <span className="voy-number">{value}</span>
        <span className="voy-unit">{unit}</span>
      </div>
      <div className="voy-player">
        <button
          type="button"
          className="voy-play"
          onClick={toggle}
          aria-label={playing ? "Pause" : p === 1 ? "Replay" : "Play"}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={playing ? "M6 5H10V19H6ZM14 5H18V19H14Z" : "M7 4L20 12 7 20Z"} />
          </svg>
        </button>
        <div className="voy-strip">
          <div className="voy-stamps">
            {stops.map((stop, i) => (
              <button
                key={stop}
                type="button"
                aria-pressed={i === Math.round(p * (stops.length - 1))}
                onClick={() => seek(i / (stops.length - 1))}
              >
                {stop}
              </button>
            ))}
          </div>
          <div
            className="voy-slider"
            style={{
              backgroundImage: "linear-gradient(to right,var(--voy) " + fill + ",#d1e3ff40 " + fill + ")",
            }}
          >
            <input
              type="range"
              min={0}
              step={1}
              max={maximum}
              aria-label={flight ? "Distance along route" : "Time in UTC"}
              aria-valuetext={description}
              value={Math.round(p * maximum)}
              onInput={(event) => seek(event.currentTarget.valueAsNumber / maximum)}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function Voyage(props: Props) {
  return <Simulation key={props.flight ? "flight" : "equinox"} {...props} />;
}
