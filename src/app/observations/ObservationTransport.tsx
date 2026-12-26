import { playbackRange } from "./playbackRange";
import { PlaybackButton } from "../PlaybackButton";
import { SmokeScanStrip, SmokeScanTime } from "./SmokeScan";
import { StoryDock } from "./StoryDock";
import type { ObservationFrame } from "./types";

export function ObservationTransport({
  frame,
  frames,
  index,
  label,
  sliderLabel = label,
  nearbyCounts,
  imagery,
  time,
  selectedTime,
  playing,
  seek,
  toggle,
}: {
  frame: ObservationFrame;
  frames: readonly ObservationFrame[];
  index: number;
  label: string;
  sliderLabel?: string;
  imagery?: boolean;
  nearbyCounts?: readonly number[] | undefined;
  time: string;
  selectedTime: string;
  playing: boolean;
  seek: (at: number) => void;
  toggle: () => void;
}) {
  const peak = nearbyCounts ? Math.max(1, ...nearbyCounts) : 1;
  const slider = (
    <input
      className="scrub-slider observation-scrub"
      aria-label={sliderLabel}
      aria-valuetext={selectedTime}
      type="range"
      {...playbackRange(index, frames.length - 1)}
      onChange={(event) => seek(frames[event.currentTarget.valueAsNumber]!.at)}
    />
  );
  return (
    <StoryDock>
      <div className="observation-transport">
        {imagery ? (
          <SmokeScanTime at={frame.at} />
        ) : (
          <span>
            <span className="observation-transport-label">{label}</span>{" "}
            {frame.timeLabel ? (
              <span className="story-dock-readout">{time}</span>
            ) : (
              <time dateTime={new Date(frame.at).toISOString()}>{time}</time>
            )}
          </span>
        )}
        {frames.length > 1 && (
          <>
            {nearbyCounts && (
              <div className="lightning-scan-strip" aria-hidden="true">
                <small>Flashes within 160 km</small>
                <div>
                  {nearbyCounts.map((count, i) => (
                    <i
                      key={frames[i]!.at}
                      data-active={i === index || undefined}
                      style={{ height: 2 + (14 * count) / peak + "px" }}
                    />
                  ))}
                </div>
              </div>
            )}
            {imagery ? (
              <div className="smoke-scan-strip">
                <SmokeScanStrip frames={frames} index={index} />
                {slider}
              </div>
            ) : (
              slider
            )}
            <div className="observatory-actions">
              <PlaybackButton playing={playing} ended={index === frames.length - 1} onClick={toggle} />
            </div>
          </>
        )}
      </div>
    </StoryDock>
  );
}
