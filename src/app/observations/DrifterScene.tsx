import { useMemo } from "react";
import { useNarrow } from "../useNarrow";
import { attr, path, place, useSurveySurface } from "../earth-stories/survey/surface";
import { driftDrawing } from "./driftDrawing";
import type { DriftLeg, ObservationFrame } from "./types";
import "./drifter-scene.css";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function DrifterScene({
  frame,
  leg,
  select,
}: {
  frame: ObservationFrame;
  leg: DriftLeg;
  select: (index: number) => void;
}) {
  const mobile = useNarrow();
  const width = mobile ? 116 : 168,
    height = mobile ? 84 : 145;
  const { positions, bar, barWidth } = useMemo(() => driftDrawing(leg, width, height), [leg, width, height]);
  const index = Math.max(
    0,
    leg.points.findIndex((p) => p.at === frame.at),
  );
  const fix = leg.points[index]!,
    current = positions[index]!;
  const speed = frame.measurements?.find((m) => m.label.toLowerCase().includes("speed"))?.value;
  const surface = useSurveySurface(
    (svg, view) => {
      const ground = view.ground(fix.lon, fix.lat, 1.003);
      const visible =
        ground && ground.x >= 0 && ground.x <= view.width && ground.y >= 0 && ground.y <= view.height;
      svg.toggleAttribute("data-outside", !visible);
      if (!visible) return [];
      const centre = view.ground(leg.target.lon, leg.target.lat, 1.003) ?? ground;
      const roomRight = centre.x + width + 44 < view.width;
      const x = Math.min(
        view.width - width - 16,
        Math.max(16, roomRight ? centre.x + 42 : centre.x - width - 42),
      );
      const y = Math.max(46, Math.min(view.height - height - (mobile ? 61 : 86), centre.y - height * 0.72));
      place(svg.querySelector("[data-drift-site]"), ground);
      place(svg.querySelector("[data-drift-record]"), { x, y });
      attr(
        svg.querySelector("[data-drift-leader]"),
        "d",
        path([ground, { x: x + current.x, y: y + current.y }]),
      );
      return [
        positions.map((p, i) => ({
          base: { x: p.x + x, y: p.y + y },
          tip: { x: p.x + x, y: p.y + y },
          along: i,
        })),
      ];
    },
    (along) => select(leg.start + Math.round(along)),
  );
  return (
    <svg
      ref={surface.ref}
      className="drift-scene"
      data-reading-at={frame.at}
      data-reading-index={leg.start + index}
      aria-label="Measured surface drifter positions, enlarged north-up"
    >
      <g aria-hidden="true">
        <path className="drift-leader" data-drift-leader="" />
        <g data-drift-site="">
          <circle r="7.5" className="drift-site-ring" />
          <circle r="2.5" className="drift-dot" />
        </g>
        <g data-drift-record="">
          <text className="drift-location" y="-23">
            {leg.location}
          </text>
          <text className="drift-date" y="-6">
            {day.format(fix.at)} · {speed}
          </text>
          <path className="drift-guide" d={path(positions)} />
          <path className="drift-wake" d={path(positions.slice(0, index + 1))} />
          {positions
            .filter((_, i) => i % 12 === 0)
            .map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r="1.6" className="drift-tick" />
            ))}
          <g data-drift-cursor="" transform={`translate(${current.x},${current.y})`}>
            <circle r="6" className="drift-site-ring" />
            <circle r="2.8" className="drift-dot" />
          </g>
          <path className="drift-scale" d={`M0,${height + 3}v4h${barWidth}v-4`} />
          <text className="drift-scale-label" x={barWidth + 6} y={height + 10}>
            {bar} km · detail
          </text>
          <rect
            x="-8"
            y="-2"
            width={width + 16}
            height={height + 7}
            className="drift-gesture"
            {...surface.events}
          />
        </g>
      </g>
    </svg>
  );
}
