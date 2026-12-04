import { useMemo } from "react";
import { attr, focusableSurvey, path, place, useSurveySurface } from "./survey/surface";
import type { EarthStoryData } from "./types";
import type { StorageRegion } from "./storageFootprint";
import "./survey/survey.css";
import "./storage-record.css";

const date = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
const width = 209;
const baseline = 64;

export function StorageRecord({
  region,
  samples,
  at,
  seek,
}: {
  region: StorageRegion;
  samples: NonNullable<EarthStoryData["series"]>[number]["samples"];
  at: number;
  seek: (index: number) => void;
}) {
  const first = samples[0]![0],
    last = samples.at(-1)![0];
  const bars = useMemo(
    () =>
      samples.map(([when, value]) => ({
        when,
        value,
        x: 3 + ((when - first) / (last - first)) * (width - 6),
        y: baseline - value * 0.62,
      })),
    [samples, first, last],
  );
  const index = Math.max(
    0,
    bars.findIndex((s) => s.when === at),
  );
  const current = bars[index]!;
  const value = (current.value < 0 ? "−" : "+") + Math.abs(current.value).toFixed(1) + " cm";
  const surface = useSurveySurface(
    (svg, f) => {
      const p = f.ground((region.west + region.east) / 2, (region.north + region.south) / 2, 1.008);
      const group = svg.querySelector("[data-storage-record]");
      if (!p || p.x < -4 || p.x > f.width + 4 || p.y < 0 || p.y > f.height) {
        place(group, null);
        attr(svg.querySelector("[data-storage-tie]"), "d", "");
        return [];
      }
      const narrow = f.width < 600;
      const x = Math.max(12, Math.min(f.width - width - 14, p.x - width - (narrow ? 10 : 50)));
      const y = Math.max(16, Math.min(f.height - 125, p.y - (narrow ? 174 : 78)));
      place(group, { x, y });
      const edge = Math.max(x + 3, Math.min(x + width - 3, p.x));
      attr(svg.querySelector("[data-storage-tie]"), "d", path([p, { x: edge, y: y + 111 }]));
      return [
        [0, 1].map((t) => ({
          base: { x: x + t * width, y: y + 34 },
          tip: { x: x + t * width, y: y + 112 },
          along: t,
        })),
      ];
    },
    (t) => {
      const wanted = first + t * (last - first);
      const closest = bars.reduce(
        (best, b, i) => (Math.abs(b.when - wanted) < Math.abs(bars[best]!.when - wanted) ? i : best),
        0,
      );
      seek(closest);
    },
  );
  return (
    <svg
      ref={surface.ref}
      className="survey-surface storage-record"
      aria-label="GRACE water storage record"
      data-at={at}
    >
      <path data-storage-tie="" className="storage-tie" aria-hidden="true" />
      <g data-storage-record="" data-off="">
        <rect className="storage-paper" x="-9" y="-8" width={width + 18} height="119" rx="3" />
        <text className="storage-region" x="0" y="7">
          {region.name}
        </text>
        <text x={width} y="7" text-anchor="end">
          {date.format(current.when)}
        </text>
        <text className="storage-amount" data-storage-value="" x="0" y="35">
          {value}
        </text>
        <text x={width} y="33" text-anchor="end">
          vs. 2004–09 mean
        </text>
        <path className="storage-zero" d={`M0,${baseline}H${width}`} />
        {bars.map((b) => (
          <path
            key={b.when}
            className={b.value < 0 ? "storage-dry" : "storage-wet"}
            d={`M${b.x},${baseline}V${b.y}`}
          />
        ))}
        <path className="storage-needle" d={`M${current.x},45V92`} />
        <circle className="storage-tip" cx={current.x} cy={current.y} r="2.7" />
        <text x="0" y="105">
          2011
        </text>
        <text x={width / 2} y="105" text-anchor="middle">
          Drag months
        </text>
        <text x={width} y="105" text-anchor="end">
          2017
        </text>
        <rect
          x="-4"
          y="37"
          width={width + 8}
          height="74"
          className="storage-hit"
          {...surface.events}
          role="slider"
          {...focusableSurvey}
          aria-label="Scrub regional water storage"
          aria-valuemin={0}
          aria-valuemax={bars.length - 1}
          aria-valuenow={index}
          aria-valuetext={date.format(at) + " · " + value}
          onKeyDown={(e) => {
            const n = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: bars.length - 1 }[e.key];
            if (n === undefined) return;
            e.preventDefault();
            seek(Math.max(0, Math.min(bars.length - 1, n)));
          }}
        />
      </g>
    </svg>
  );
}
