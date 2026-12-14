import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { loadOrbitMaps, orbitFrame } from "./orbit";
import "./planet.css";

type Props = {
  phone: boolean;
  paused: boolean;
  quiet: boolean;
  setQuiet: (quiet: boolean) => void;
};

const motionQuery = "(prefers-reduced-motion: reduce)";
const isVisible = () => !document.hidden;
function listenVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function UtcClock() {
  const now = () => new Date().toISOString().slice(11, 19);
  const [time, setTime] = useState(now);
  useEffect(() => {
    const timer = window.setInterval(() => setTime(now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <time className="orbit-utc" dateTime={time}>
      {time} UTC
    </time>
  );
}

function Globe({
  phone,
  running,
  unavailable,
}: {
  phone: boolean;
  running: boolean;
  unavailable: (failed: boolean) => void;
}) {
  const globe = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);
  const size = phone ? 520 : 752;
  const [maps, setMaps] = useState<Awaited<ReturnType<typeof loadOrbitMaps>>>();
  const paint = useRef<((time: number) => void) | null>(null);

  useEffect(() => {
    let live = true;
    loadOrbitMaps(phone).then(
      (data) => {
        if (live) setMaps(data);
      },
      () => {
        if (live && !paint.current) unavailable(true);
      },
    );
    return () => {
      live = false;
    };
  }, [phone, unavailable]);

  useLayoutEffect(() => {
    if (!maps) return;
    const target = globe.current!;
    const context = target.getContext("2d");
    if (!context) {
      unavailable(true);
      return;
    }
    const image = context.createImageData(size, size);
    const render = orbitFrame(size, maps, image.data);
    paint.current = (time) => {
      if (render(time)) context.putImageData(image, 0, 0);
    };
    paint.current(elapsed.current);
    target.dataset.painted = "true";
    unavailable(false);
    return () => {
      paint.current = null;
    };
  }, [maps, size, unavailable]);

  useEffect(() => {
    if (!running || !maps) return;
    let frame = 0;
    let previous = performance.now();
    function step(now: number) {
      elapsed.current += Math.max(0, Math.min(now - previous, 100));
      previous = now;
      paint.current?.(elapsed.current);
      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [running, maps]);

  return (
    <canvas
      className="orbit-disc"
      ref={globe}
      width={size}
      height={size}
      role="img"
      aria-label="Illustrated Earth with sunlit terrain and city lights"
    />
  );
}

export function Planet({ phone, paused, quiet, setQuiet }: Props) {
  const [playing, setPlaying] = useState(() => !matchMedia(motionQuery).matches);
  const [failed, setFailed] = useState(false);
  const visible = useSyncExternalStore(listenVisibility, isVisible);
  const room = useRef<HTMLDivElement>(null);
  const hide = useRef<HTMLButtonElement>(null);
  const wake = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);

  useEffect(() => {
    const preference = matchMedia(motionQuery);
    const pause = () => setPlaying(false);
    preference.addEventListener("change", pause);
    return () => preference.removeEventListener("change", pause);
  }, []);

  useLayoutEffect(() => {
    if (!quiet) {
      if (restore.current) hide.current?.focus({ preventScroll: true });
      restore.current = false;
      return;
    }
    restore.current = true;
    wake.current?.focus({ preventScroll: true });
    const node = room.current!;
    return () => {
      if (document.fullscreenElement === node) void document.exitFullscreen().catch(() => {});
    };
  }, [quiet]);

  useEffect(() => {
    if (!quiet) return;
    const onChange = () => {
      if (document.fullscreenElement !== room.current) setQuiet(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [quiet, setQuiet]);

  function hideControls() {
    setQuiet(true);
    // The stage itself still fills the window on devices without native fullscreen.
    if (!document.fullscreenElement && document.fullscreenEnabled) {
      void room.current?.requestFullscreen?.().catch(() => {});
    }
  }

  return (
    <div className="orbit-room" ref={room}>
      <Globe phone={phone} running={playing && !failed && visible && !paused} unavailable={setFailed} />
      {quiet ? (
        <button
          type="button"
          className="orbit-wake"
          ref={wake}
          aria-label="Show controls"
          onClick={() => setQuiet(false)}
          onKeyDown={(event) => {
            if (event.key === "Tab") {
              event.preventDefault();
              setQuiet(false);
            }
          }}
        />
      ) : (
        <>
          {visible && !paused && <UtcClock />}
          <div className="orbit-footer">
            <div className="orbit-caption">
              <h2>Earth</h2>
              <span>{failed ? "Still illustration" : "Low orbit   /   Simulation"}</span>
            </div>
            <div className="orbit-actions">
              {!failed && (
                <button
                  type="button"
                  className="orbit-toggle"
                  aria-label={playing ? "Pause orbit" : "Play orbit"}
                  onClick={() => setPlaying((value) => !value)}
                >
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
                    <path d={playing ? "M6 4h4v16H6zm8 0h4v16h-4z" : "M6 3l14 9-14 9Z"} />
                  </svg>
                </button>
              )}
              <button type="button" className="orbit-hide" ref={hide} onClick={hideControls}>
                Hide controls
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  aria-hidden="true"
                >
                  <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />
                </svg>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
