import { useEffect, useRef, useState } from "react";
import { PlaybackButton } from "../PlaybackButton";

export function NightPlayback({
  start,
  at,
  end,
  seek,
}: {
  start: number;
  at: number;
  end: number;
  seek: (at: number, trace: boolean) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const control = useRef<HTMLButtonElement>(null);
  const cursor = useRef({ at, seek });
  cursor.current = { at, seek };
  useEffect(() => {
    if (!playing) return;
    const pause = (event: Event) => {
      if (!control.current?.contains(event.target as Node)) setPlaying(false);
    };
    const timer = window.setInterval(() => {
      const next = Math.min(end, cursor.current.at + 3 * 60_000);
      cursor.current.seek(next, true);
      if (next >= end) setPlaying(false);
    }, 50);
    document.addEventListener("visibilitychange", pause);
    document.addEventListener("pointerdown", pause, true);
    document.addEventListener("keydown", pause, true);
    document.addEventListener("input", pause, true);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", pause);
      document.removeEventListener("pointerdown", pause, true);
      document.removeEventListener("keydown", pause, true);
      document.removeEventListener("input", pause, true);
    };
  }, [playing, end]);
  return (
    <PlaybackButton
      playing={playing}
      buttonRef={control}
      ended={at >= end}
      aria-label={playing ? "Pause night" : at >= end ? "Replay night" : "Play night"}
      onClick={() => {
        if (!playing && at >= end) seek(start, true);
        setPlaying(!playing);
      }}
    />
  );
}
