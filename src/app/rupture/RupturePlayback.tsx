import { playbackRange } from "../observations/playbackRange";
import { useId } from "react";
import { StoryDock } from "../observations/StoryDock";
import { PlaybackButton } from "../PlaybackButton";
import { MODEL_SECONDS } from "./ruptureModel";

export function RupturePlayback({
  modelTime,
  inspect,
  playing,
  ended,
  reduced,
  playback,
}: {
  modelTime: number;
  inspect: (seconds: number) => void;
  playing: boolean;
  ended: boolean;
  reduced: boolean;
  playback: () => void;
}) {
  const timeId = useId();
  return (
    <StoryDock label="Tōhoku playback">
      <div className="survey-transport" data-comparing="true">
        <div className="story-dock-time">
          <label htmlFor={timeId}>Modeled rupture time</label>
          <span className="story-dock-readout">+{Math.round(modelTime)} s</span>
        </div>
        <input
          id={timeId}
          className="scrub-slider"
          type="range"
          {...playbackRange(
            modelTime >= MODEL_SECONDS ? Math.ceil(MODEL_SECONDS) : Math.round(modelTime),
            Math.ceil(MODEL_SECONDS),
          )}
          aria-valuetext={`+${Math.round(modelTime)} seconds`}
          onChange={(event) => inspect(event.currentTarget.valueAsNumber)}
        />
        {!reduced && (
          <div className="story-dock-actions">
            <PlaybackButton playing={playing} ended={ended} onClick={playback} />
          </div>
        )}
      </div>
    </StoryDock>
  );
}
