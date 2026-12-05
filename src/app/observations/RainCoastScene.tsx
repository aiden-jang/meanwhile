import coast from "../../sources/earth-stories/california-coast.json";
import strip from "../../sources/observations/rain-coast/transect.png";
import { attr, focusableSurvey, path, place, useSurveySurface } from "../earth-stories/survey/surface";
import { useMedia } from "../useNarrow";
import { rainArchiveTimes, rainCity, rainRange, scanClock } from "./rainCoastRecord";
import "./rain-coast.css";

const inRegion = ([lon, lat]: number[]) => lon! > -129 && lon! < -116 && lat! > 31.5 && lat! < 43.95;
const coastSegments = coast.flatMap((polygon) =>
  polygon.flatMap((ring) => {
    const lines: number[][][] = [];
    let segment: number[][] = [];
    for (const point of ring) {
      if (inRegion(point)) segment.push(point);
      else if (segment.length) {
        lines.push(segment);
        segment = [];
      }
    }
    if (segment.length) lines.push(segment);
    return lines.filter((line) => line.length > 1);
  }),
);

export function RainCoastScene({
  at,
  seek,
}: {
  at?: number | undefined;
  seek?: ((at: number) => void) | undefined;
}) {
  const small = useMedia("(max-width: 767px), (max-height: 500px) and (pointer: coarse)");
  const narrowPhone = useMedia("(max-width: 350px)");
  const index = at === undefined ? -1 : rainArchiveTimes.indexOf(at);
  const ready = at !== undefined && index >= 0 && !!seek;
  const count = rainArchiveTimes.length;
  const width = narrowPhone ? 108 : small ? 128 : 240;
  const height = small ? 73 : 108;
  const step = height / count;
  const y = (index + 0.5) * step;
  const surface = useSurveySurface(
    (svg, view) => {
      const shore = view.ground(rainCity.lon, rainCity.lat, 1.01);
      const west = view.ground(-136.45, rainCity.lat, 1.01);
      const visible =
        shore &&
        (!ready || west) &&
        shore.x > 2 &&
        shore.x < view.width - 2 &&
        shore.y > 2 &&
        shore.y < view.height - 2;
      svg.toggleAttribute("data-outside", !visible);
      if (!visible) return [];
      const coastPath = coastSegments
        .map((line) =>
          path(
            line.flatMap(([lon, lat]) => {
              const p = view.ground(lon!, lat!, 1.01);
              return p ? [p] : [];
            }),
          ),
        )
        .join("");
      attr(svg.querySelector(".rain-coastline"), "d", coastPath);
      place(svg.querySelector(".rain-cell"), shore);
      const label = svg.querySelector("[data-rain-cell-label]");
      const left = shore.x > view.width - (small ? 117 : 151);
      attr(label, "text-anchor", left ? "end" : "start");
      attr(label, "transform", "translate(" + (left ? -10 : 10) + ",-8)");
      if (!ready || !west) return [];
      const state = view.ground(-118.65, 36.1, 1.01);
      if (state && Math.abs(state.y - shore.y) > (small ? 21 : 25))
        place(svg.querySelector(".rain-state-name"), state);
      else place(svg.querySelector(".rain-state-name"), null);
      const south = view.ground(-118.24, 34.05, 1.01);
      if (
        south &&
        south.y < view.height - 55 &&
        south.x < view.width - 70 &&
        Math.abs(south.y - shore.y) > 46
      )
        place(svg.querySelector(".rain-southern-city"), south);
      else place(svg.querySelector(".rain-southern-city"), null);
      const ground = Array.from({ length: 22 }, (_, i) =>
        view.ground(-136.45 + (14 * i) / 21, rainCity.lat, 1.01),
      ).flatMap((p) => (p ? [p] : []));
      const transect = path(ground);
      attr(svg.querySelector(".rain-sample-line"), "d", transect);
      attr(svg.querySelector(".rain-transect-ink"), "d", transect);
      const minX = small ? 46 : 65;
      const maxX = view.width - width - 16;
      let x = Math.max(minX, Math.min(maxX, (west.x + shore.x - width) / 2));
      let top = Math.max(
        48,
        Math.min(view.height - height - (small ? 53 : 75), Math.max(shore.y, west.y) + (small ? 45 : 64)),
      );
      // The visible coast reading needs its own space when the strip is clamped against the sheet.
      const labelWidth = small ? 117 : 151;
      const cityLeft = shore.x - (left ? labelWidth : 5);
      const cityRight = shore.x + (left ? 5 : labelWidth);
      const clearWest = cityLeft - 8 - width - (small ? 7 : 10);
      const clearEast = cityRight + 8 + (small ? 40 : 54);
      const above = shore.y - (small ? 36 : 48) - height - 38;
      if (x > clearWest && x < clearEast && top > above && top - 8 < shore.y + 22) {
        if (clearWest >= minX) x = clearWest;
        else if (clearEast <= maxX) x = clearEast;
        else top = Math.max(48, above);
      }
      place(svg.querySelector(".rain-strip"), { x, y: top });
      attr(
        svg.querySelector(".rain-transect-leads"),
        "d",
        path([west, { x, y: top }]) + path([shore, { x: x + width, y: top + y }]),
      );
      return [
        rainArchiveTimes.map((_, i) => ({
          base: { x, y: top + (i + 0.5) * step },
          tip: { x: x + width, y: top + (i + 0.5) * step },
          along: i,
        })),
      ];
    },
    (along) => seek?.(rainArchiveTimes[Math.round(along)]!),
  );

  return (
    <svg
      ref={surface.ref}
      className="rain-coast-scene"
      data-at={at}
      aria-label="California storm, 5 January 2023"
    >
      <g>
        <path className="rain-coastline" />
        <path className="rain-transect-leads" />
        <path className="rain-sample-line" />
        <path className="rain-transect-ink" pathLength="1" />
        {ready && (
          <text className="rain-state-name" textAnchor="middle">
            California
          </text>
        )}
        {ready && (
          <g className="rain-southern-city">
            <circle r="2" className="rain-cell-core" />
            <text x="5" y="4">
              Los Angeles
            </text>
          </g>
        )}
        <g className="rain-cell">
          <circle className="rain-cell-ring" r="5" />
          <circle className="rain-cell-core" r="1.8" />
          <g data-rain-cell-label="">
            <text className="rain-city-name">San Francisco</text>
            {ready && (
              <text className="rain-cell-rate" y={small ? 15 : 20}>
                {rainRange(index)}
              </text>
            )}
          </g>
        </g>
        {ready && (
          <g className="rain-strip">
            <rect
              className="rain-strip-matte"
              x={small ? -40 : -54}
              y="-8"
              width={width + (small ? 47 : 64)}
              height={height + 46}
              rx="2"
            />
            <rect className="rain-strip-base" width={width} height={height} />
            <image width={width} height={height} href={strip} preserveAspectRatio="none" />
            <path className="rain-scan-rule" d={`M-3,${y}h${width + 6}`} />
            <circle className="rain-scan-endpoint" cx={width} cy={y} r="2.5" />
            <path className="rain-scan-tab" d={`M-3,${y}l-5,-4v8z`} />
            <text className="rain-clock" x="-9" y={Math.max(8, y + 4)} textAnchor="end">
              {scanClock(at)}
            </text>
            <text className="rain-axis" y={height + 15}>
              {small ? "Pacific" : "Pacific · 136.5°W"}
            </text>
            <text className="rain-axis" x={width} y={height + 15} textAnchor="end">
              {small ? "Coast" : "Coast · 122.5°W"}
            </text>
            <text className="rain-gesture-label" y={height + 32}>
              ↕ Drag scan · UTC
            </text>
            <rect
              className="rain-strip-gesture"
              x="-5"
              y="-4"
              width={width + 10}
              height={height + 8}
              role="slider"
              {...focusableSurvey}
              aria-orientation="vertical"
              aria-label="Drag through California storm scans"
              aria-valuemin={0}
              aria-valuemax={count - 1}
              aria-valuenow={index}
              aria-valuetext={scanClock(at) + " UTC"}
              onKeyDown={(event) => {
                const next = {
                  ArrowDown: index + 1,
                  ArrowUp: index - 1,
                  ArrowRight: index + 1,
                  ArrowLeft: index - 1,
                  Home: 0,
                  End: count - 1,
                }[event.key];
                if (next === undefined) return;
                event.preventDefault();
                seek(rainArchiveTimes[Math.max(0, Math.min(next, count - 1))]!);
              }}
              {...surface.events}
            />
          </g>
        )}
      </g>
    </svg>
  );
}
