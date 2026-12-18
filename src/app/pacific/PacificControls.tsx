import { type CSSProperties } from "react";
import { useMedia } from "../useNarrow";
import { castStops } from "./aloha";
import { positionAt, comparison } from "./oceanSamples";
import { underwaterStart } from "./pacificMoment";
const approach = [
  { name: "Orbit", position: 0 },
  { name: "Waterline", position: 435 },
  { name: "Deep ocean", position: 754 },
  { name: "Seafloor", position: 1000 },
];
const atlanticStops = [
  { name: "Surface", position: underwaterStart },
  ...[500, 1000, 1500].map((depth) => ({ name: depth / 1000 + " km", position: positionAt(depth, true) })),
  { name: "Bottom", position: 1000 },
];
function layer(meters: number) {
  if (meters < 200) return "Near the surface";
  if (meters < 1000) return "Twilight zone";
  if (meters < 4000) return "Deep ocean";
  return "Abyssal zone";
}
export function PacificControls({
  position,
  meters,
  section,
  valueText,
  returning,
  onSeek,
  onJump,
  atlantic,
  playback,
  onPlay,
  crossing,
}: {
  position: number;
  meters: number;
  section: boolean;
  valueText: string;
  returning: string;
  onSeek: (next: number) => void;
  onJump: (next: number) => void;
  atlantic: boolean;
  playback: string;
  onPlay: () => void;
  crossing: boolean;
}) {
  const gesture = useMedia("(pointer: coarse)") ? "Drag" : "Scroll";
  const under = position >= underwaterStart;
  const stops = under ? (atlantic ? atlanticStops : castStops) : approach;
  const verb = playback === "playing" ? "Pause" : playback === "paused" ? "Resume" : "Play";
  const action = verb + " journey";
  return (
    <footer
      className="pacific-controls"
      style={{ "--pacific-progress": position / 10 + "%" } as CSSProperties}
    >
      <div className="pacific-controls-heading">
        <button
          type="button"
          aria-label={action}
          title={action}
          disabled={!!returning}
          onClick={onPlay}
          className="ocean-play"
          data-story-playing={playback === "playing" || undefined}
        >
          <svg width="19" height="19" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d={playback === "playing" ? "M4 3h4v14H4zm8 0h4v14h-4z" : "M4 2l13 8-13 8z"} />
          </svg>
          <span aria-hidden="true">{verb}</span>
        </button>
        <label htmlFor="pacific-depth">
          {returning ||
            (crossing
              ? "Crossing the globe"
              : under
                ? atlantic
                  ? "Pacific · " + comparison(meters).pacific.toFixed(2) + " °C"
                  : layer(meters)
                : gesture + " down to descend")}
        </label>
        <span data-depth-scale="" hidden={!section}>
          Depth scale
        </span>
        {under && !section && !atlantic && <span className="cast-credit">HOT · Cast 355–2</span>}
        {under && !returning && (
          <button type="button" onClick={() => onJump(0)}>
            Orbit <span aria-hidden="true">↗</span>
          </button>
        )}
      </div>
      <input
        id="pacific-depth"
        aria-label="Descent position"
        aria-valuetext={valueText}
        type="range"
        min="0"
        max="1000"
        step={atlantic ? 0.01 : 1}
        onKeyDown={(e) => {
          if (!atlantic || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
          e.preventDefault();
          onSeek(position + (e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : -1));
        }}
        value={position}
        disabled={!!returning}
        onInput={(e) => onSeek(e.currentTarget.valueAsNumber)}
      />
      <div className="pacific-stops">
        {stops.map((stop) => (
          <button
            key={stop.name}
            type="button"
            aria-current={position === stop.position ? "step" : undefined}
            disabled={!!returning}
            onClick={() => onJump(stop.position)}
          >
            {stop.name}
          </button>
        ))}
      </div>
    </footer>
  );
}
