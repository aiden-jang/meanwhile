import { useId, useState } from "react";
import { WINDOWS } from "./windows";

export function LayerWindow({
  hours,
  onChange,
  held,
  onLive,
}: {
  hours: number;
  onChange: (hours: number) => void;
  held: boolean;
  onLive: () => void;
}): JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const controls = useId();
  const period = hours > 24 && hours % 24 === 0 ? `${hours / 24} days` : `${hours} hours`;
  return (
    <>
      <button
        type="button"
        className="report-window-toggle"
        aria-label={`Time window, ${period}`}
        aria-expanded={expanded}
        aria-controls={controls}
        onClick={() => setExpanded(!expanded)}
      >
        {period}
        <span aria-hidden="true" className="report-chevron" />
      </button>
      <section id={controls} hidden={!expanded} aria-label="Layer time window" className="report-window">
        <div className="flex gap-2" role="group" aria-label="Window">
          {WINDOWS.map((window) => (
            <button
              type="button"
              key={window.hours}
              aria-pressed={hours === window.hours}
              onClick={() => onChange(window.hours)}
              className="min-h-11 cursor-pointer rounded-md border border-hairline px-3 text-xs text-dim aria-pressed:bg-raised aria-pressed:text-ink"
            >
              {window.label}
            </button>
          ))}
        </div>
        <p className="layer-note">This time window also applies to earthquake reports.</p>
        {held && (
          <button
            type="button"
            onClick={onLive}
            className="min-h-11 cursor-pointer text-xs underline underline-offset-4"
          >
            Return to live
          </button>
        )}
      </section>
    </>
  );
}
