import { useMemo } from "react";
import { useNarrow } from "../useNarrow";
import { attr, clamp, path, place, useSurveySurface } from "./survey/surface";
import type { EarthStoryData } from "./types";
import "./reef-record.css";

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

export function ReefRecord({
  data,
  at,
  seek,
}: {
  data: EarthStoryData;
  at: number;
  seek: (index: number) => void;
}) {
  const narrow = useNarrow();
  const width = narrow ? 200 : 294,
    height = narrow ? 42 : 60;
  const profile = useMemo(() => {
    const samples = new Map(data.series?.[0]?.samples);
    const max = Math.max(4, Math.ceil(Math.max(0, ...samples.values()) / 4) * 4);
    let d = "",
      linked = false;
    const first = data.frames[0]!.at,
      span = data.frames.at(-1)!.at - first || 1;
    const readings = data.frames.map((frame) => {
      const x = ((frame.at - first) / span) * width;
      const heat = samples.get(frame.at);
      const y = heat === undefined ? undefined : height - (heat / max) * height;
      if (y !== undefined) d += (linked ? "L" : "M") + x.toFixed(2) + "," + y.toFixed(2);
      linked = y !== undefined;
      return { x, y, heat, at: frame.at };
    });
    return { d, readings, max };
  }, [data, width, height]);
  const index = Math.max(
    0,
    data.frames.findIndex((frame) => frame.at === at),
  );
  const current = profile.readings[index]!;
  const min = profile.readings[0]!.at,
    span = profile.readings.at(-1)!.at - min || 1;
  const surface = useSurveySurface(
    (svg, frame) => {
      const p = frame.ground(-81.4, 24.4, 1.003);
      const group = svg.querySelector("[data-reef-record]");
      const visible = p && p.x >= 0 && p.x <= frame.width && p.y >= 0 && p.y <= frame.height;
      svg.toggleAttribute("data-outside", !visible);
      if (!visible) return [];
      const x = Math.max(14, Math.min(frame.width - width - 14, p.x + 45));
      const y = Math.max(72, Math.min(frame.height - 86, p.y - (narrow ? 70 : 114)));
      place(group, { x, y });
      place(svg.querySelector("[data-reef-site]"), p);
      const left = p.x <= x + width / 2,
        edge = left ? x - 4 : x + width + 4;
      attr(
        svg.querySelector("[data-reef-leader]"),
        "d",
        path([p, { x: edge + (left ? -17 : 17), y: y + height + 7 }, { x: edge, y: y + height + 7 }]),
      );
      return [
        [0, 1].map((t) => ({
          base: { x: x + width * t, y: y - 8 },
          tip: { x: x + width * t, y: y + height + 12 },
          along: t,
        })),
      ];
    },
    (along) => {
      const target = min + clamp(along) * span;
      const next = profile.readings.reduce(
        (best, r, i, all) => (Math.abs(r.at - target) < Math.abs(all[best]!.at - target) ? i : best),
        0,
      );
      seek(next);
    },
  );
  return (
    <svg
      className="survey-surface reef-record"
      ref={surface.ref}
      aria-label="Heat stress at the Florida Keys offshore pixel"
      data-reading-at={at}
    >
      <g aria-hidden="true">
        <path className="reef-leader" data-reef-leader="" />
        <g data-reef-site="">
          <circle r="7" className="reef-ring" />
          <circle r="2.2" className="reef-point" />
        </g>
        <g data-reef-record="">
          <text x="0" y="-32" className="reef-location">
            Florida Keys
          </text>
          <text x="0" y="-12" className="reef-value">
            {current.heat === undefined ? "No heat-stress reading" : current.heat.toFixed(1) + " °C-weeks"}
          </text>
          <text x={width} y="-12" text-anchor="end">
            {date.format(at)}
          </text>
          <path d={`M0,${height}H${width}`} className="reef-rule" />
          <g className="reef-threshold">
            <path d={`M0,${height * (1 - 4 / profile.max)}H${width}`} />
            <text x="-5" y={height * (1 - 4 / profile.max) + 3} text-anchor="end">
              4
            </text>
          </g>
          <path d={profile.d} className="reef-trace" />
          <clipPath id="reef-elapsed">
            <rect x="-2" y="-2" width={current.x + 2} height={height + 5} />
          </clipPath>
          <path d={profile.d} clipPath="url(#reef-elapsed)" className="reef-elapsed" />
          <path d={`M${current.x},-3V${height + 4}`} className="reef-cursor" />
          {current.y !== undefined && <circle cx={current.x} cy={current.y} r="3.8" className="reef-point" />}
          <text x="0" y={height + 19}>
            {month.format(min)}
          </text>
          <text x={width} y={height + 19} text-anchor="end">
            {month.format(min + span)}
          </text>
          <rect
            x="-3"
            y="-7"
            width={width + 6}
            height={height + 18}
            className="reef-touch"
            {...surface.events}
          />
        </g>
      </g>
    </svg>
  );
}
