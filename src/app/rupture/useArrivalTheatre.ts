import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { holdReadingLocation } from "../viewLocation";
import type { ReplayProps } from "../observations/RecordedReplay";
import { captureReplayFrame, restoreReplayFrame } from "../observations/replayReturn";

type Camera = Pick<ReplayProps, "map" | "onMap" | "readCamera" | "restoreCamera">;
export function useArrivalTheatre(camera: Camera) {
  const [token] = useState(() => crypto.randomUUID());
  const [open, setOpen] = useState(false);
  const active = useRef(false);
  const releaseLocation = useRef<() => void>();
  const previous = useRef<ReturnType<typeof captureReplayFrame>>();
  const latest = useRef(camera);
  latest.current = camera;
  const enter = useCallback(
    (opener: HTMLElement) => {
      if (active.current) return;
      previous.current = { ...captureReplayFrame(latest.current), focus: opener };
      releaseLocation.current = holdReadingLocation();
      history.pushState({ ...history.state, arrivalTheatre: token }, "");
      active.current = true;
      setOpen(true);
    },
    [token],
  );
  const exit = useCallback(() => {
    if (!active.current) return;
    if (history.state?.arrivalTheatre === token) history.back();
    else {
      active.current = false;
      setOpen(false);
    }
  }, [token]);
  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const next = event.state?.arrivalTheatre === token;
      if (next === active.current) return;
      if (next) releaseLocation.current = holdReadingLocation();
      active.current = next;
      setOpen(next);
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      releaseLocation.current?.();
    };
  }, [token]);
  useLayoutEffect(() => {
    if (!open && previous.current) {
      releaseLocation.current?.();
      releaseLocation.current = undefined;
      restoreReplayFrame(previous.current, latest.current, () =>
        document.getElementById("watch-station-arrivals"),
      );
    }
  }, [open]);
  return { open, enter, exit };
}
