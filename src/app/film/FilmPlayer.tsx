import { filmTime } from "./filmTime";
import { films } from "./films";
import type { FilmId } from "./filmIds";
import type { usePlayback } from "./usePlayback";

export function FilmPlayer({
  id,
  playback,
  quiet,
}: {
  id: FilmId;
  playback: ReturnType<typeof usePlayback>;
  quiet: () => void;
}) {
  const { steps } = films[id];
  if (!steps.length) return null;
  const { p, playing, toggle, seek } = playback;
  const active = Math.round(p * (steps.length - 1));
  const time = filmTime(id, p);
  return (
    <div className="film-player">
      <button
        type="button"
        className="film-circle film-toggle"
        onClick={toggle}
        aria-label={playing ? "Pause" : p === 1 ? "Replay" : "Play"}
      >
        <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" fill="currentColor">
          <path d={playing ? "M6 4h4v16H6zm8 0h4v16h-4z" : "M6 3l14 9-14 9Z"} />
        </svg>
      </button>
      {id === "ambient" ? (
        <button type="button" className="film-pill" onClick={quiet}>
          Hide controls
        </button>
      ) : (
        <div className="film-timeline">
          {time && <span className="film-clock">{time}</span>}
          <div className="film-stops">
            {steps.map((chapter, i) => (
              <button
                key={chapter}
                type="button"
                aria-pressed={i === active}
                onClick={() => seek(i / (steps.length - 1))}
              >
                {chapter}
              </button>
            ))}
          </div>
          <div
            className="film-track"
            style={{
              backgroundImage:
                "linear-gradient(90deg,var(--film-accent) " + 100 * p + "%,#ffffff50 " + 100 * p + "%)",
            }}
          >
            {steps.map((step) => (
              <i key={step} aria-hidden="true" />
            ))}
            <input
              aria-label="Scene progress"
              aria-valuetext={steps[active] + " " + time}
              type="range"
              min={0}
              max={1000}
              value={Math.round(p * 1000)}
              onInput={(event) => seek(+event.currentTarget.value / 1000)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
