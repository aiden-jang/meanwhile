import { useState, type CSSProperties } from "react";
import { useMedia } from "../useNarrow";
import { castStops } from "./aloha";
import { underwaterStart } from "./pacificMoment";

const approach = [
  { name: "Orbit", position: 0 },
  { name: "Waterline", position: 435 },
  { name: "Deep ocean", position: 754 },
  { name: "Seafloor", position: 1000 },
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
}: {
  position: number;
  meters: number;
  section: boolean;
  valueText: string;
  returning: string;
  onSeek: (next: number) => void;
  onJump: (next: number) => void;
}) {
  const gesture = useMedia("(pointer: coarse)") ? "Drag" : "Scroll";
  // Keep a drag that started in orbit on the same scale until the pointer is released.
  const [holdingApproach, setHoldingApproach] = useState(false);
  const under = position >= underwaterStart;
  const minimum = under && !holdingApproach ? underwaterStart : 0;
  const progress = (position - minimum) / (1000 - minimum);
  return (
    <footer
      className="pacific-controls"
      style={{ "--pacific-progress": `${progress * 100}%` } as CSSProperties}
    >
      <div className="pacific-controls-heading">
        <label htmlFor="pacific-depth">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
            <path d="M2 12h3l2-6 3 13 3-16 3 13 2-6 2 2h2" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          {returning ||
            (under ? layer(meters) : position ? `${gesture} to change depth` : `${gesture} down to descend`)}
        </label>
        <span data-depth-scale="" hidden={!section}>
          Depth scale
        </span>
        {under && !section && <span>HOT · Cast 355–2</span>}
        {under && !returning && (
          <button type="button" onClick={() => onJump(0)}>
            Orbit
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 20 20" fill="none">
              <path d="M4 16 16 4M5 4h11v11" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        )}
      </div>
      <input
        id="pacific-depth"
        aria-label="Descent position"
        aria-valuetext={valueText}
        type="range"
        min={minimum}
        max="1000"
        value={position}
        disabled={!!returning}
        onPointerDown={(event) => {
          if (!under) {
            event.currentTarget.setPointerCapture(event.pointerId);
            setHoldingApproach(true);
          }
        }}
        onLostPointerCapture={() => setHoldingApproach(false)}
        onInput={(event) => onSeek(event.currentTarget.valueAsNumber)}
      />
      <div className="pacific-stops">
        {(under ? castStops : approach).map((stop) => (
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
