import { attr, focusableSurvey, path, place, useSurveySurface } from "./survey/surface";
import type { FireSample } from "./fireSamples";
import "./fire-field.css";

const utc = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const sampleKey = (sample: FireSample) => `heat:${sample.lon},${sample.lat}`;

export function FireField({
  samples,
  at,
  selected,
  select,
}: {
  samples: readonly FireSample[];
  at: number;
  selected: string;
  select: (key: string) => void;
}) {
  const index = Math.max(
    0,
    samples.findIndex((d) => sampleKey(d) === selected),
  );
  const active = samples[index];
  const { ref } = useSurveySurface(
    (svg, frame) => {
      const sites = samples.map(({ lon, lat }) => frame.ground(lon, lat, 1.0095));
      sites.forEach((p, i) => {
        const visible = p && p.x >= 12 && p.x <= frame.width - 12 && p.y >= 12 && p.y <= frame.height - 12;
        place(svg.querySelector(`[data-fire-pin="${i}"]`), visible ? p : null);
      });
      const p = sites[index];
      const caption = svg.querySelector("[data-fire-caption]");
      const leader = svg.querySelector("[data-fire-leader]");
      if (!p || p.x < 10 || p.x > frame.width - 10 || p.y < 10 || p.y > frame.height - 10) {
        place(caption, null);
        attr(leader, "d", "");
        return [];
      }
      const narrow = frame.width < 600;
      const side = p.x < frame.width / 2 ? 1 : -1;
      const boxWidth = narrow ? 128 : 160;
      const tx = narrow
        ? 18
        : Math.min(frame.width - 20 - boxWidth, Math.max(20, p.x + (side === 1 ? 40 : -boxWidth - 40)));
      const ty = narrow ? 52 : Math.max(90, Math.min(frame.height - 132, p.y - 148));
      place(caption, { x: tx, y: ty });
      const edge = Math.max(tx + 10, Math.min(tx + boxWidth - 10, p.x));
      attr(leader, "d", path([p, { x: edge, y: ty + 45 }, { x: edge, y: ty + 36 }]));
      return [];
    },
    () => {},
  );
  if (!active) return null;
  const choose = (i: number) => {
    const s = samples[i];
    if (s) select(sampleKey(s));
  };
  return (
    <svg
      ref={ref}
      className="survey-surface fire-field"
      aria-label="Inspect recorded VIIRS heat detections"
      data-scan={at}
      data-sample={sampleKey(active)}
    >
      <path className="fire-leader" data-fire-leader="" aria-hidden="true" />
      <g data-fire-caption="" aria-hidden="true">
        <text className="fire-pass" x="0" y="-17">
          {utc.format(at)} UTC
        </text>
        <text className="fire-power" x="0" y="8">
          {active.power.toFixed(1)}
          <tspan> MW</tspan>
        </text>
        <text className="fire-units" x="0" y="26">
          Radiative power
        </text>
      </g>
      {samples.map((s, i) => (
        <g
          key={i}
          role="button"
          {...focusableSurvey}
          className="fire-pixel"
          data-fire-pin={i}
          aria-label={`Inspect ${s.power.toFixed(1)} MW detection at ${s.lat.toFixed(3)}° N, ${Math.abs(s.lon).toFixed(3)}° W`}
          aria-pressed={i === index}
          onClick={() => choose(i)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              choose(i);
            }
          }}
        >
          <circle className="fire-target" r="22" />
          <circle className="fire-outer" r={i === index ? 11 : 7} />
          <circle className="fire-core" r="2.5" />
        </g>
      ))}
    </svg>
  );
}
