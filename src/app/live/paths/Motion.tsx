import { useState, useRef, useEffect } from "react";
import { useReducedMotion } from "../useLiveTour";
import { EarthPin } from "../EarthControls";
import { Top, Paper } from "./Controls";
import { utc, editionDate } from "../moment";
import type { LiveProps } from "../LiveLanding";
import { reportAnalytics } from "../../../../analytics/browser";
export function Motion({ live, home }: { live: LiveProps; home: () => void }) {
  const reduced = useReducedMotion();
  const [quiet, toggle] = useState(false),
    [help, show] = useState(false),
    [moment] = useState(live.moment),
    [k, set] = useState(live.startIndex);
  const still = quiet || reduced;
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const place = moment.stops[k];
  function jump(delta: number) {
    set((i) => (i + delta + 3) % 3);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (help || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        jump(e.key === "ArrowRight" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [help]);
  useEffect(() => {
    if (k === 2) reportAnalytics({ name: "tour_completed" });
  }, [k]);
  return (
    <div className="geo">
      <Top home={home} label="Controls" action={() => show(true)}>
        <button aria-pressed={still} disabled={reduced} className="textAction" onClick={() => toggle(!quiet)}>
          Motion {still ? "off" : "on"}
        </button>
      </Top>
      <div
        className="swipe"
        role="group"
        aria-label="Swipe between places"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) {
            start.current = null;
            return;
          }
          start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onPointerUp={(e) => {
          const s = start.current;
          start.current = null;
          if (!s || s.id !== e.pointerId) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.5) jump(dx < 0 ? 1 : -1);
        }}
      />
      <EarthPin live={live} aim={place} at={moment.at} label={place.tag} open={() => jump(1)} still={still} />
      <section aria-live="polite">
        <small>
          {editionDate(moment.at)} · {utc(moment.at)} / {k + 1} of 3
        </small>
        <h1>{place.name}.</h1>
        <p>{place.description}</p>
        <div className="row">
          <button aria-label="Previous place" className="edge" onClick={() => jump(-1)}>
            ←
          </button>
          <button className="primary" onClick={() => jump(1)}>
            {k === 2 ? "Back to start" : "Next place"} →
          </button>
        </div>
      </section>
      <div className="chapters">
        {moment.stops.map((o, i) => (
          <button key={i} aria-pressed={i === k} onClick={() => set(i)}>
            <span>{o.clock}</span>
            <strong>{o.name}</strong>
          </button>
        ))}
      </div>
      {help && (
        <Paper title="Tour controls" close={() => show(false)}>
          <p>Swipe across the globe, use the arrow keys or choose a place below.</p>
          {reduced ? (
            <p>Your device’s reduced motion preference stays on.</p>
          ) : (
            <button className="primary" onClick={() => toggle(!quiet)}>
              {quiet ? "Restore motion" : "Reduce motion"}
            </button>
          )}
        </Paper>
      )}
    </div>
  );
}
