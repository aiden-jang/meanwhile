import { useMemo } from "react";
import { useNarrow } from "../useNarrow";
import { attr, path, place, useSurveySurface } from "../earth-stories/survey/surface";
import { compassFrom, type SwellStation } from "./swellReading";
import "./swell-scene.css";

const clock = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

export function SwellScene({
  station,
  at,
  seek,
}: {
  station: SwellStation;
  at: number;
  seek: (at: number) => void;
}) {
  const small = useNarrow();
  const width = small ? 138 : 208,
    height = small ? 34 : 48;
  const { steps } = station;
  const samples = useMemo(() => {
    const high = Math.max(1, ...steps.map((s) => s.height ?? 0));
    const first = steps[0]!.at,
      duration = steps.at(-1)!.at - first;
    return steps.map((s) => ({
      x: duration ? (width * (s.at - first)) / duration : 0,
      y: s.height === null ? null : height * (1 - s.height / high),
    }));
  }, [steps, width, height]);
  const index = Math.max(
    0,
    steps.findIndex((s) => s.at === at),
  );
  const step = steps[index]!,
    dot = samples[index]!;
  const { direction } = step;
  const draw = samples
    .map((p, i) =>
      p.y === null
        ? ""
        : (i && samples[i - 1]!.y !== null ? "L" : "M") + p.x.toFixed(1) + "," + p.y.toFixed(1),
    )
    .join("");
  const surface = useSurveySurface(
    (svg, view) => {
      const g = view.ground(station.lon, station.lat, 1.003);
      const visible = g && g.x >= 0 && g.x <= view.width && g.y >= 0 && g.y <= view.height;
      svg.toggleAttribute("data-outside", !visible);
      if (!visible) return [];
      place(svg.querySelector("[data-swell-buoy]"), g);
      const right = g.x - width - 38 < 12;
      const x = Math.max(12, Math.min(view.width - width - 12, right ? g.x + 32 : g.x - width - 32));
      const y = Math.max(54, Math.min(view.height - height - (small ? 96 : 76), g.y + (small ? 24 : 42)));
      place(svg.querySelector("[data-swell-record]"), { x, y });
      attr(svg.querySelector(".swell-lead"), "d", path([g, { x: right ? x : x + width, y: y - 9 }]));
      const rays = svg.querySelector(".swell-crest-set");
      if (direction !== null) {
        const bearing = (direction * Math.PI) / 180;
        const directionOnEarth = view.ground(
          station.lon + (Math.sin(bearing) * 0.25) / Math.cos((station.lat * Math.PI) / 180),
          station.lat + Math.cos(bearing) * 0.25,
          1.003,
        );
        rays?.toggleAttribute("data-off", !directionOnEarth);
        if (directionOnEarth)
          attr(
            rays,
            "transform",
            "rotate(" +
              ((Math.atan2(directionOnEarth.x - g.x, g.y - directionOnEarth.y) * 180) / Math.PI).toFixed(2) +
              ")",
          );
      }
      return [
        samples.map((p, i) => ({
          base: { x: x + p.x, y: y - 8 },
          tip: { x: x + p.x, y: y + height + 12 },
          along: i,
        })),
      ];
    },
    (along) => seek(steps[Math.round(along)]!.at),
  );
  return (
    <svg
      ref={surface.ref}
      className="swell-scene"
      data-station={station.id}
      data-at={at}
      aria-label={"Wave forecast near " + station.name}
    >
      <g aria-hidden="true">
        <path className="swell-lead" />
        <g data-swell-buoy="">
          {direction !== null && (
            <g className="swell-crest-set">
              {[20, 37, 54, 71].map((offset) => (
                <path
                  key={offset}
                  d={`M${-offset * 0.62 - 8},${-offset + 4} Q0,${-offset - 5} ${offset * 0.62 + 8},${-offset + 4}`}
                />
              ))}
              <path className="swell-approach" d="M0,-29V-10m-3,-4 3,4 3,-4" />
            </g>
          )}
          <circle className="swell-eye" r="5.5" />
          <circle className="swell-core" r="2.1" />
        </g>
        <g data-swell-record="">
          <text className="swell-site-name" y="-13">
            {station.name}
          </text>
          <line className="swell-datum" x2={width} y1={height + 1} y2={height + 1} />
          <path className="swell-trace" d={draw} />
          <line className="swell-needle" x1={dot.x} x2={dot.x} y1="-3" y2={height + 1} />
          {dot.y !== null && <circle cx={dot.x} cy={dot.y} r="3.5" className="swell-core" />}
          <text className="swell-amount" y={height + 18}>
            {step.height === null ? "Height unavailable" : step.height.toFixed(1) + " m forecast"}
          </text>
          <text className="swell-heading" y={height + 34}>
            {direction === null ? "Direction unavailable" : "Swell from " + compassFrom(direction)}
          </text>
          <rect
            className="swell-pick"
            x="-6"
            y="-7"
            width={width + 12}
            height={height + 19}
            {...surface.events}
          />
        </g>
      </g>
      <title>
        {station.name} · {clock.format(at)} UTC · Drag the forecast trace
      </title>
    </svg>
  );
}
