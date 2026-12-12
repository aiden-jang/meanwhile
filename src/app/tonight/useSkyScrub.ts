import { useId, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

// The invitation and full-screen sky use different slider hosts. Keep the native
// range alive through its first drag, including a release outside the track.
export function useSkyScrub(started: boolean) {
  const [pointer, setPointer] = useState<number | null>(null);
  const observing = started && pointer === null;
  const ref = useRef<HTMLInputElement>(null);
  const restore = useRef(false);
  useLayoutEffect(() => {
    if (pointer === null) return;
    const release = () => setPointer(null);
    const end = (event: PointerEvent) => {
      if (event.pointerId === pointer) release();
    };
    window.addEventListener("pointerup", end, true);
    window.addEventListener("pointercancel", end, true);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointerup", end, true);
      window.removeEventListener("pointercancel", end, true);
      window.removeEventListener("blur", release);
    };
  }, [pointer]);
  useLayoutEffect(() => {
    if (observing && restore.current) ref.current?.focus({ preventScroll: true });
    restore.current = false;
  }, [observing]);
  const range = {
    id: useId(),
    ref,
    onPointerDown(event: ReactPointerEvent<HTMLInputElement>) {
      if (!observing && event.isPrimary && event.button === 0) setPointer(event.pointerId);
    },
    onInputCapture() {
      if (!observing) restore.current = true;
    },
  };
  return { observing, range };
}
