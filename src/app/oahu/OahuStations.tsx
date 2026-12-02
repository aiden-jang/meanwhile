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
}: {
  tide: boolean;
  value: string;
  clock: string;
  ready: boolean;
}) {
  const surface = useSurveySurface(
    (svg, frame) => {
      for (const [i, p] of ports.entries()) {
        const geo = frame.ground(p.lon, p.lat);
        const g = svg.querySelector("[data-station='" + i + "']");
        place(
          g,
          geo && geo.x > 8 && geo.x < frame.width - 8 && geo.y > 20 && geo.y < frame.height - 25 ? geo : null,
        );
        if (!geo || !g) continue;
        const side = i === 0 || geo.x > frame.width - (frame.width < 600 ? 127 : 165) ? -1 : 1,
          down = i === 0 ? 1 : -1;
        attr(g.querySelector("[data-label]"), "text-anchor", side === -1 ? "end" : "start");
        const dx = side * (frame.width < 600 ? 17 : 33),
          dy = down * (frame.width < 600 ? 21 : 32);
        attr(g.querySelector("path"), "d", `M0 0L${dx} ${dy}h${side * 12}`);
        attr(g.querySelector("[data-label]"), "transform", `translate(${dx + side * 17} ${dy + 3})`);
      }
      return [];
    },
    () => {},
  );
  return (
    <svg
      className="survey-surface oahu-stations"
      data-oahu-ready={ready || undefined}
      ref={surface.ref}
      aria-label="Honolulu Harbor and Mokapu Point on Oʻahu"
    >
      {ports.map((p, i) => {
        const active = tide ? i === 0 : i === 1;
        return (
          <g key={p.label} data-station={i} data-active={active || undefined} data-off="">
            <circle className="oahu-halo" r={active ? 7 : 4} />
            <circle className="oahu-pin" r="2.5" />
            <path />
            <g data-label="" textAnchor={i === 0 ? "end" : "start"}>
              <text>{p.label}</text>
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
  );
}
