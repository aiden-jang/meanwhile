import type { ButtonHTMLAttributes, Ref } from "react";
import { PlaybackIcon } from "./PlaybackIcon";
import "./playback-button.css";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "type"> & {
  playing: boolean;
  ended?: boolean;
  startLabel?: string | undefined;
  buttonRef?: Ref<HTMLButtonElement>;
};

export function PlaybackButton({
  playing,
  ended = false,
  startLabel,
  buttonRef,
  className = "",
  ...props
}: Props) {
  return (
    <button
      {...props}
      ref={buttonRef}
      type="button"
      className={`story-playback ${className}`}
      data-playback-start={!playing || undefined}
      data-playback-intro={(!playing && !ended && !!startLabel) || undefined}
    >
      <PlaybackIcon playing={playing} ended={ended} />
      {playing ? "Pause" : ended ? "Replay" : (startLabel ?? "Play")}
    </button>
  );
}
