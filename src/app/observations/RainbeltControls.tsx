import { refreshAnnotations } from "../../globe/annotationInput";
import "./rain-coast.css";

export const rainCoast = { lon: -126, lat: 42, zoom: 1.88 };

export function RainbeltControls({ pause, archive }: { pause: () => void; archive?: boolean }) {
  if (archive)
    return (
      <div className="rain-archive-guide">
        <p>Each row follows one scan from the Pacific to San Francisco. Drag up or down to change time.</p>
        <div className="rain-archive-key">
          <span>
            <i data-ramp="rain" />
            Rain
          </span>
          <span>
            <i data-ramp="snow" />
            Snow
          </span>
          <small>Light → heavy</small>
        </div>
      </div>
    );
  return (
    <div className="observatory-actions" role="group" aria-label="Rainbelt framing">
      <button
        type="button"
        onClick={() => {
          pause();
          refreshAnnotations(rainCoast);
        }}
      >
        Focus the Pacific coast
      </button>
      <button
        type="button"
        onClick={() => {
          pause();
          refreshAnnotations({ lon: -150, lat: 6, zoom: 0.9 });
        }}
      >
        See wider coverage
      </button>
    </div>
  );
}
