import { useRef } from "react";
import { useSurveySurface, attr, place } from "../earth-stories/survey/surface";
const ports = [
  { lon: -157.8645, lat: 21.3033, label: "Honolulu Harbor" },
  { lon: -157.6814, lat: 21.4145, label: "Mokapu Point" },
];
export function OahuStations({
  tide,
  value,
  clock,
  ready,
  openBuoy,
}: {
  tide: boolean;
  value: string;
  clock: string;
  ready: boolean;
  openBuoy?: ((trigger: string) => void) | undefined;
}) {
  const buoy = useRef<HTMLButtonElement>(null);
  const surface = useSurveySurface(
    (svg, frame) => {
      const [harbor, offshore] = ports.map((p) => frame.ground(p.lon, p.lat));
      const narrow = frame.width < 600;
      const distinct = harbor && offshore && Math.hypot(harbor.x - offshore.x, harbor.y - offshore.y) > 18;
      for (const [i, geo] of [harbor, offshore].entries()) {
        const g = svg.querySelector("[data-station='" + i + "']");
        place(
          g,
          geo &&
            (distinct || i === (tide ? 0 : 1)) &&
            geo.x > 8 &&
            geo.x < frame.width - 8 &&
            geo.y > 20 &&
            geo.y < frame.height - 25
            ? geo
            : null,
        );
        const button = i === 1 ? buoy.current : null;
        if (button) button.hidden = !g || g.hasAttribute("data-off");
        if (!geo || !g) continue;
        const room = narrow ? 156 : 206;
        const side = geo.x < room ? 1 : geo.x > frame.width - room || i === 0 ? -1 : 1;
        const down = geo.y < 50 ? 1 : geo.y > frame.height - 65 || i === 1 ? -1 : 1;
        attr(g.querySelector("[data-label]"), "text-anchor", side === -1 ? "end" : "start");
        const dx = side * (narrow ? 17 : 33),
          dy = down * (narrow ? 21 : 32);
        if (button) {
          const x = geo.x + dx + side * 17;
          const y = geo.y + dy;
          button.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(${side === -1 ? "-100%" : "0"},-50%)`;
        }
        attr(g.querySelector("path"), "d", `M0 0L${dx} ${dy}h${side * 12}`);
        attr(g.querySelector("[data-label]"), "transform", `translate(${dx + side * 17} ${dy + 3})`);
      }
      return [];
    },
    () => {},
  );
  return (
    <>
      <svg
        className="survey-surface oahu-stations"
        data-oahu-ready={ready || undefined}
        ref={surface.ref}
        aria-label="Honolulu Harbor and Mokapu Point on Oʻahu"
      >
        {ports.map((p, i) => {
          const active = tide ? i === 0 : i === 1;
          const interactive = !!openBuoy && i === 1;
          return (
            <g key={p.label} data-station={i} data-active={active || undefined} data-off="">
              <circle className="oahu-halo" r={active ? 7 : 4} />
              <circle className="oahu-pin" r="2.5" />
              <path />
              <g data-label="" textAnchor={i === 0 ? "end" : "start"}>
                {!interactive && <text>{p.label}</text>}
                {active && (
                  <text y="19" className="oahu-map-reading">
                    {value} · {clock}
                  </text>
                )}
              </g>
            </g>
          );
        })}
      </svg>
      {openBuoy && (
        <button
          type="button"
          id="related-story-mokapu-pin"
          className="oahu-buoy-anchor"
          ref={buoy}
          hidden
          aria-label="Inspect Mokapu Point wave buoy"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            openBuoy(event.currentTarget.id);
          }}
        >
          Mokapu Point
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M3 9l6-6M3 3h6v6" fill="none" stroke="currentColor" strokeWidth="1.3" />
          </svg>
        </button>
      )}
    </>
  );
}
