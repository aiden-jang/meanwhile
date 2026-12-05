import {
  attr,
  focusableSurvey,
  path,
  place,
  useSurveySurface,
  type Row,
} from "../earth-stories/survey/surface";
import type { PlateTrack } from "./plateTrack";
import "./plate-scene.css";

export function PlateScene({
  track,
  at,
  seek,
}: {
  track: PlateTrack;
  at: number;
  seek: (at: number) => void;
}) {
  const index = track.fixes.findIndex((fix) => fix.at === at);
  const held = track.fixes[index];
  const last = track.fixes.length - 1;
  const surface = useSurveySurface(
    (svg, view) => {
      const strips: Row[][] = [];
      let strip: Row[] = [];
      for (const [i, fix] of track.fixes.entries()) {
        const p = view.ground(fix.lon, fix.lat, 1.009);
        const prior = strip.at(-1);
        if (!p || (prior && Math.abs(prior.base.x - p.x) > view.width * 0.7)) {
          if (strip.length) strips.push(strip);
          strip = [];
        }
        if (p) strip.push({ base: p, tip: p, along: i });
      }
      if (strip.length) strips.push(strip);
      const visible = strips.flat();
      const selected = visible.find((row) => row.along === index);
      const origin = visible.find((row) => row.along === 0)?.base;
      const end = visible.find((row) => row.along === last)?.base;
      const separated = (p: Row["base"] | undefined, pixels: number) =>
        selected && p && Math.hypot(p.x - selected.base.x, p.y - selected.base.y) > pixels ? p : null;
      place(svg.querySelector("[data-plate-origin]"), separated(origin, 78));
      place(svg.querySelector("[data-plate-end]"), index === 0 ? separated(end, 68) : null);
      const routes = strips.map((rows) => path(rows.map((row) => row.base))).join("");
      attr(svg.querySelector(".plate-route"), "d", routes);
      attr(svg.querySelector(".plate-touch"), "d", routes);
      attr(
        svg.querySelector(".plate-traveled"),
        "d",
        strips.map((rows) => path(rows.filter((row) => row.along <= index).map((row) => row.base))).join(""),
      );
      const ticks = visible.filter((row) => row.along % 5 === 0 || row.along === last);
      attr(
        svg.querySelector(".plate-fixes"),
        "d",
        ticks.map((row) => "M" + row.base.x.toFixed(1) + "," + row.base.y.toFixed(1) + "h.01").join(""),
      );
      place(svg.querySelector(".plate-pin"), selected?.base ?? null);
      if (selected) {
        const { x, y } = selected.base;
        const narrow = view.width < 540;
        const right = x < (narrow ? 160 : 214);
        const tx = Math.max(10, Math.min(view.width - 10, x + (right ? 24 : -24)));
        const ty = Math.max(45, y - (narrow ? 23 : 32));
        const label = svg.querySelector(".plate-reading");
        place(label, { x: tx, y: ty });
        attr(label, "text-anchor", right ? "start" : "end");
        attr(
          svg.querySelector(".plate-lead"),
          "d",
          path([
            { x, y },
            { x: tx, y: ty + 4 },
          ]),
        );
      } else {
        place(svg.querySelector(".plate-reading"), null);
        attr(svg.querySelector(".plate-lead"), "d", "");
      }
      return strips;
    },
    (along) => {
      const fix = track.fixes[Math.round(along)];
      if (fix) seek(fix.at);
    },
  );
  const text = held ? (held.age ? `${held.age} million years ago` : "Present day") : "";
  const step = (e: React.KeyboardEvent<SVGGElement>) => {
    const delta = (
      { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -index, End: last - index } as Record<
        string,
        number
      >
    )[e.key];
    if (delta === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    seek(track.fixes[Math.max(0, Math.min(last, index + delta))]!.at);
  };
  return (
    <svg
      ref={surface.ref}
      className="plate-scene"
      aria-label={track.name + " on its reconstructed plate"}
      data-age={held?.age}
    >
      <path className="plate-route" aria-hidden="true" />
      <path className="plate-traveled" aria-hidden="true" />
      <path className="plate-fixes" aria-hidden="true" />
      <g data-plate-origin="" className="plate-reference" aria-hidden="true">
        <circle r="3.6" />
        <text x="-7" y="-7" textAnchor="end">
          Today
        </text>
      </g>
      <g data-plate-end="" className="plate-reference" aria-hidden="true">
        <circle r="3.6" />
        <text x="9" y="3">
          {track.fixes[last]?.age} Ma
        </text>
      </g>
      <path className="plate-touch" {...surface.events} aria-hidden="true" />
      <path className="plate-lead" aria-hidden="true" />
      <g className="plate-reading" aria-hidden="true">
        <text className="plate-place">{track.name}</text>
        <text className="plate-age" y="16">
          {text}
        </text>
      </g>
      <g
        className="plate-pin"
        role="slider"
        aria-label={"Drag " + track.name + " along its plate path"}
        aria-valuemin={0}
        aria-valuemax={track.fixes[last]?.age}
        aria-valuenow={held?.age}
        aria-valuetext={text}
        {...focusableSurvey}
        onKeyDown={step}
        {...surface.events}
      >
        <title>Drag along the marked path to rewind the continents</title>
        <circle className="plate-grab" r="23" />
        <circle className="plate-ring" r="10" />
        <circle className="plate-center" r="3.6" />
      </g>
    </svg>
  );
}
