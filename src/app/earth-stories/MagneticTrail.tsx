import { useMemo } from "react";
import type { EarthStoryData } from "./types";
import { EARTH_RADIUS_KM, DEG } from "../../geo/sphere";
import type { Pixel } from "../../globe/surveyProjection";
import { attr, clamp, focusableSurvey, path, place, useSurveySurface, type Row } from "./survey/surface";
import "./survey/survey.css";
import "./magnetic-trail.css";

export function MagneticTrail({
  data,
  index,
  seek,
  map,
}: {
  data: EarthStoryData;
  index: number;
  seek: (index: number) => void;
  map: boolean;
}) {
  const poles = useMemo(() => data.frames.map((f) => f.marks![0]!), [data]);
  const last = poles.length - 1,
    pole = poles[index]!;
  const year = new Date(data.frames[index]!.at).getUTCFullYear();
  const distance = Math.round((90 - pole.lat) * DEG * EARTH_RADIUS_KM);
  const surface = useSurveySurface(
    (svg, f) => {
      const compact = f.width < 560;
      const rows: Row[][] = [];
      let strip: Row[] = [];
      const trail = poles.map((p) => f.ground(p.lon, p.lat, 1.005));
      for (let i = 0; i < trail.length; i++) {
        const pt = trail[i],
          prev = strip.at(-1);
        if (!pt || (prev && Math.abs(prev.base.x - pt.x) > f.width * 0.65)) {
          if (strip.length > 1) rows.push(strip);
          strip = [];
        }
        if (pt) strip.push({ base: pt, tip: pt, along: i });
      }
      if (strip.length > 1) rows.push(strip);
      const trace = rows.map((row) => path(row.map((r) => r.base))).join("");
      const elapsed = rows
        .map((row) => path(row.filter((r) => r.along <= index).map((r) => r.base)))
        .join("");
      for (const el of svg.querySelectorAll("[data-trajectory]")) attr(el, "d", trace);
      attr(svg.querySelector("[data-elapsed]"), "d", elapsed);
      const active = trail[index] ?? null,
        axis = f.ground(pole.lon, 90, 1.005);
      place(svg.querySelector("[data-active]"), active);
      const section: Pixel[] = [];
      for (let j = 0; j <= 12; j++) {
        const pt = f.ground(pole.lon, pole.lat + ((90 - pole.lat) * j) / 12, 1.005);
        if (pt) section.push(pt);
      }
      attr(svg.querySelector("[data-meridian]"), "d", path(section));
      place(svg.querySelector("[data-axis]"), axis);
      const axisLabel = svg.querySelector("[data-axis-label]");
      if (axis && axisLabel) {
        const right = axis.x < f.width - 95 && (!active || axis.x > active.x - 16);
        attr(axisLabel, "x", String(map ? 12 - axis.x : right ? 10 : -10));
        attr(axisLabel, "text-anchor", map || right ? "start" : "end");
        attr(
          svg.querySelector("[data-parallel]"),
          "d",
          map
            ? path([
                { x: 0, y: axis.y },
                { x: f.width, y: axis.y },
              ])
            : "",
        );
      }
      const label = svg.querySelector("[data-pole-label]");
      const leader = svg.querySelector("[data-leader]");
      if (active && active.x >= 0 && active.x <= f.width && active.y >= 0 && active.y < f.height) {
        const w = compact ? 119 : 139,
          gap = compact ? 22 : 36;
        // Choose a clear patch of ocean for the legend. Keep its writing upright as the map unfolds.
        const xRight = active.x + gap,
          xLeft = active.x - gap - w;
        const choices = [xLeft, xRight].flatMap((x) =>
          [-35, 51].map((dy) => {
            const tx = Math.max(10, Math.min(f.width - w - 10, x));
            const ty = Math.max(45, Math.min(f.height - (compact ? 56 : 80), active.y + dy));
            let cost = Math.abs(x - tx) * 2;
            const inside = (p: Pixel) =>
              p.x >= tx - 7 && p.x <= tx + w + 7 && p.y >= ty - 30 && p.y <= ty + 30;
            if (axis && inside(axis)) cost += 200;
            for (let i = 0; i < trail.length; i += 2) {
              const p = trail[i];
              if (p && inside(p)) cost += 4;
            }
            return { x: tx, y: ty, cost };
          }),
        );
        const best = choices.reduce((a, b) => (b.cost < a.cost ? b : a));
        place(label, best);
        const right = best.x > active.x;
        const edge = { x: right ? best.x - 4 : best.x + w + 2, y: best.y - 14 };
        attr(leader, "d", path([active, { x: edge.x + (right ? -7 : 7), y: edge.y }, edge]));
      } else {
        place(label, null);
        attr(leader, "d", "");
      }
      for (const [n, i] of [
        [0, 0],
        [1, last],
      ] as const) {
        const p = trail[i],
          el = svg.querySelector(`[data-end="${n}"]`);
        const clear =
          p &&
          active &&
          Math.hypot(active.x - p.x, active.y - p.y) > (compact ? 90 : 115) &&
          (!axis || Math.abs(axis.x - p.x) > 112 || Math.abs(axis.y - p.y) > 36);
        place(el, clear ? p : null);
      }
      return rows;
    },
    (along) => seek(Math.round(along)),
  );
  return (
    <svg
      className="survey-surface magnetic-trail"
      ref={surface.ref}
      aria-label="Modelled magnetic pole track"
      data-year={year}
    >
      <path className="mag-axis-link" data-meridian="" />
      <path className="mag-trail-halo" data-trajectory="" />
      <path className="mag-track" data-trajectory="" />
      <path className="mag-travelled" data-elapsed="" />
      <path className="mag-parallel" data-parallel="" />
      <g className="mag-end" data-end="0">
        <circle r="2.2" />
        <text x="7" y="13">
          1900
        </text>
      </g>
      <g className="mag-end" data-end="1">
        <circle r="2.2" />
        <text x="-4" y="-9" text-anchor="end">
          2025
        </text>
      </g>
      <g className="mag-axis" data-axis="">
        <path d="M-5 0H5M0 -5V5" />
        <text y="-10" data-axis-label="">
          {map ? "90° N" : "True north"}
        </text>
      </g>
      <path className="mag-leader" data-leader="" />
      <g data-active="">
        <circle className="mag-ring" r="8" />
        <circle className="mag-point" r="3.4" />
      </g>
      <g data-pole-label="">
        <text y="-17" className="mag-heading">
          MAGNETIC NORTH
        </text>
        <text y="8" className="mag-year">
          {year}
        </text>
        <text y="24" className="mag-offset">
          {distance.toLocaleString("en-US")} km from true north
        </text>
      </g>
      <path
        {...surface.events}
        {...focusableSurvey}
        className="mag-touch"
        data-trajectory=""
        role="slider"
        aria-label="Magnetic pole year"
        aria-valuemin={new Date(data.frames[0]!.at).getUTCFullYear()}
        aria-valuemax={new Date(data.frames[last]!.at).getUTCFullYear()}
        aria-valuenow={year}
        onKeyDown={(e) => {
          const target = {
            ArrowRight: index + 1,
            ArrowUp: index + 1,
            ArrowLeft: index - 1,
            ArrowDown: index - 1,
            Home: 0,
            End: last,
          }[e.key];
          if (target === undefined) return;
          e.preventDefault();
          seek(clamp(target, last));
        }}
      />
    </svg>
  );
}
