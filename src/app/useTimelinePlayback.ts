import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { createPlaybackClock, step, type PlaybackRate, type Scrub } from "./scrub";

export function useTimelinePlayback(
  playing: boolean,
  windowMs: number,
  setScrub: Dispatch<SetStateAction<Scrub>>,
  archive: { from: number; to: number } | null,
) {
  const [rate, setRate] = useState<PlaybackRate>(1);
  const [clock] = useState(() => createPlaybackClock(rate));
  const onRateChange = useCallback(
    (next: PlaybackRate) => {
      clock.setRate(next, performance.now());
      setRate(next);
    },
    [clock],
  );

  // Twenty ticks a second bounds the cost of re-rendering the rail and re-syncing the event layer.
  useEffect(() => {
    if (!playing) return;
    let timer = 0;
    function visibility() {
      window.clearInterval(timer);
      if (document.hidden) return;
      clock.reset(performance.now());
      timer = window.setInterval(() => {
        const dt = clock.tick(performance.now());
        const at = Date.now();
        setScrub((scrub) => step(scrub, archive ?? { from: at - windowMs, to: at }, dt));
      }, 50);
    }
    document.addEventListener("visibilitychange", visibility);
    visibility();
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [clock, playing, windowMs, setScrub, archive]);
  return { rate, onRateChange };
}
