import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { holdReadingLocation } from "../viewLocation";
import { captureReplayFrame, restoreReplayFrame } from "./replayReturn";
import "./field-chapter.css";

type Camera = Parameters<typeof captureReplayFrame>[0];

export function useFieldChapter(camera: Camera, key: string, openerId: string) {
  const [token] = useState(() => crypto.randomUUID());
  const [open, setOpen] = useState(false);
  const active = useRef(false);
  const closing = useRef(false);
  const releaseLocation = useRef<() => void>();
  const previous = useRef<ReturnType<typeof captureReplayFrame>>();
  const latest = useRef(camera);
  latest.current = camera;

  const enter = useCallback(
    (opener: HTMLElement) => {
      if (active.current) return;
      previous.current = { ...captureReplayFrame(latest.current), focus: opener };
      history.pushState({ ...history.state, [key]: token }, "");
      releaseLocation.current = holdReadingLocation();
      active.current = true;
      setOpen(true);
    },
    [key, token],
  );

  const exit = useCallback(() => {
    if (!active.current || closing.current) return;
    if (history.state?.[key] === token) {
      closing.current = true;
      history.back();
    } else {
      active.current = false;
      setOpen(false);
    }
  }, [key, token]);

  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const next = event.state?.[key] === token;
      if (next === active.current) return;
      if (next) releaseLocation.current = holdReadingLocation();
      active.current = next;
      closing.current = false;
      setOpen(next);
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      releaseLocation.current?.();
    };
  }, [key, token]);

  useLayoutEffect(() => {
    if (open || !previous.current) return;
    releaseLocation.current?.();
    releaseLocation.current = undefined;
    restoreReplayFrame(previous.current, latest.current, () => document.getElementById(openerId));
  }, [open, openerId]);
  return { open, enter, exit };
}
