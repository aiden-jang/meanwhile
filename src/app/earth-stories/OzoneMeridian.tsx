import type { StoryFrame } from "./types";
import { SURVEY_RASTER_RADIUS } from "../../globe/surveyLens";
import { attr, clamp, focusableSurvey, path, place, useSurveySurface, type Row } from "./survey/surface";
import "./survey/survey.css";
import "./ozone-meridian.css";

export function OzoneMeridian({
  divider,
  setDivider,
  areas,
}: {
  areas: StoryFrame["ozoneAreas"];
  divider: number;
  setDivider: (value: number) => void;
}) {
  const lon = divider * 3.6 - 180;
  const text = Math.abs(lon) < 0.5 ? "0°" : Math.round(Math.abs(lon)) + (lon < 0 ? "° W" : "° E");
  const survey = useSurveySurface(
    (svg, f) => {
      const ground = (x: number, y: number) => f.ground(x, y, SURVEY_RASTER_RADIUS);
      const pole = ground(lon, -90);
      place(
        svg.querySelector("[data-south-pole]"),
        pole && pole.x > 38 && pole.x < f.width - 38 && pole.y > 48 && pole.y < f.height * 0.78 ? pole : null,
      );
      const meridian = Array.from({ length: 51 }, (_, n) => ground(lon, -90 + n)).filter((p) => p !== null);
      attr(svg.querySelector("[data-seam]"), "d", path(meridian));
      const latitudes = [-64, -60, -68, -56, -72, -52, -76, -48];
      const safe = (p: ReturnType<typeof ground>) =>
        !!p && p.x > 60 && p.x < f.width - 60 && p.y > (f.width < 560 ? 74 : 110) && p.y < f.height * 0.77;
      const latitude = latitudes.find((lat) => safe(ground(lon, lat))) ?? -64;
      const grip = ground(lon, latitude);
      place(svg.querySelector("[data-meridian-grip]"), grip);
      const east = ground(lon + 1, latitude);
      const rightIsEast = !east || !grip || east.x >= grip.x;
      for (const year of ["2006", "2019"]) {
        const label = svg.querySelector('[data-season="' + year + '"]');
        const right = year === "2019" ? rightIsEast : !rightIsEast;
        const stackLeft = grip && grip.x + 99 > f.width - 2;
        const stackRight = grip && grip.x - 99 < 2;
        const x = stackLeft ? -99 : stackRight || right ? 36 : -99;
        const y = stackLeft || stackRight ? (year === "2006" ? -24 : 24) : 0;
        attr(label, "transform", `translate(${x} ${y})`);
      }
      const rows: Row[][] = [];
      let row: Row[] = [];
      for (let i = -180; i <= 180; i += 3) {
        const a = ground(i, latitude - 12),
          b = ground(i, latitude + 12);
        if (!a || !b || (row.length && Math.abs(row.at(-1)!.base.x - a.x) > f.width / 2)) {
          if (row.length > 1) rows.push(row);
          row = [];
        }
        if (a && b) row.push({ base: a, tip: b, along: (i + 180) / 3.6 });
      }
      if (row.length > 1) rows.push(row);
      return rows;
    },
    (value) => setDivider(Math.round(clamp(value, 100))),
  );
  return (
    <svg className="survey-surface ozone-meridian" ref={survey.ref} aria-label="Antarctic season comparison">
      <path data-seam="" className="ozone-meridian-line" />
      <g data-south-pole="">
        <circle r="3" fill="#102727" stroke="#eff6df" />
        <text x="7" y="4">
          90° S
        </text>
      </g>
      <g
        data-meridian-grip=""
        className="ozone-grip"
        role="slider"
        {...focusableSurvey}
        aria-label="Drag the boundary between the 2006 and 2019 scans"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={divider}
        aria-valuetext={text}
        {...survey.events}
        onKeyDown={(event) => {
          const next = { ArrowLeft: divider - 1, ArrowRight: divider + 1, Home: 0, End: 100 }[event.key];
          if (next === undefined) return;
          event.preventDefault();
          event.stopPropagation();
          setDivider(clamp(next, 100));
        }}
      >
        {areas?.map(({ year, area }) => (
          <g key={year} className="ozone-plaque" data-season={year}>
            <rect x="0" y="-22" width="63" height="44" rx="3" />
            <text x="6" y="-7">
              {year}
            </text>
            <text x="6" y="10" className="ozone-area">
              {area === null ? "—" : area.toFixed(2)}
            </text>
          </g>
        ))}
        <rect x="-40" y="-22" width="80" height="44" fill="transparent" />
        <rect className="ozone-grip-body" x="-31" y="-15" width="62" height="30" rx="15" />
        <path className="ozone-grip-ink" d="m-13 -4 -4 4 4 4 M13 -4l4 4 -4 4 M-2 -6v12 M2 -6v12" />
      </g>
    </svg>
  );
}
