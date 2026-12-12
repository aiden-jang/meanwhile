import { PLAYBACK_RATES, type PlaybackRate } from "./scrub";
import type { TimelineProps } from "./Timeline";

export function TimeControls({
  rate,
  onRateChange,
  onStep,
  playing,
  onPlayToggle,
  onLive,
  archived,
  parked,
  cursor,
}: Pick<
  TimelineProps,
  | "rate"
  | "onRateChange"
  | "onStep"
  | "playing"
  | "onPlayToggle"
  | "onLive"
  | "archived"
  | "parked"
  | "cursor"
>) {
  const step = (direction: -1 | 1) => (
    <button
      type="button"
      aria-label={direction < 0 ? "Previous interval" : "Next interval"}
      disabled={direction < 0 ? cursor <= 0 : !parked}
      onClick={() => onStep(direction)}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
        <path
          transform={direction < 0 ? "translate(20 0) scale(-1 1)" : undefined}
          d="M4 4.8a.85.85 0 0 1 1.3-.72l7.94 5.2a.86.86 0 0 1 0 1.44L5.3 15.92A.85.85 0 0 1 4 15.2ZM15 4h1.8v12H15z"
        />
      </svg>
    </button>
  );
  return (
    <div className="time-controls">
      {step(-1)}
      <button
        type="button"
        onClick={onPlayToggle}
        aria-label={playing ? "Pause" : "Play the window through"}
        aria-keyshortcuts="Space"
        className="time-play"
      >
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 20 20" fill="currentColor">
          <path
            d={
              playing
                ? "M4.8 3.5H9v13H4.8zm6.3 0h4.2v13h-4.2z"
                : "M5.5 4a1.1 1.1 0 0 1 1.66-.95l10 6a1.1 1.1 0 0 1 0 1.9l-10 6A1.1 1.1 0 0 1 5.5 16z"
            }
          />
        </svg>
      </button>
      {step(1)}
      <label className="time-speed">
        <select
          aria-label="Playback speed"
          value={rate}
          onChange={(e) => onRateChange(Number(e.target.value) as PlaybackRate)}
        >
          {PLAYBACK_RATES.map((r) => (
            <option key={r} value={r}>
              {r}×
            </option>
          ))}
        </select>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      </label>
      {parked ? (
        <button
          type="button"
          className="time-follow"
          onClick={onLive}
          aria-description={archived ? "Jump to end of day" : "Return to live"}
        >
          {archived ? "Day end" : "Go live"}
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path
              d="M1 7h10M7 3l4 4-4 4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
        </button>
      ) : (
        <span className="time-follow" data-live={!archived || undefined}>
          {archived ? "Day end" : "Live"}
        </span>
      )}
    </div>
  );
}
