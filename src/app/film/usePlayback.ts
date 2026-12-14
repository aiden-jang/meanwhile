import { useEffect, useState } from "react";
import type { FilmId } from "./filmIds";
import { films } from "./films";
import { sceneProgress } from "./filmTime";

export function usePlayback(id: FilmId | null, blocked: boolean) {
  const [p, setProgress] = useState(id ? films[id].start : 0);
  const [playing, setPlaying] = useState(
    () =>
      !!id &&
      !!films[id].steps.length &&
      id !== "time" &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (!id) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const pause = () => setPlaying(false);
    preference.addEventListener("change", pause);
    return () => preference.removeEventListener("change", pause);
  }, [id]);
  useEffect(() => {
    if (!playing || blocked) return;
    let last = performance.now(),
      handle = 0;
    const duration = id === "ambient" ? 84000 : id === "strike" ? 15000 : 31000;
    function render(at: number) {
      if (at - last >= 40) {
        const delta = Math.min(90, at - last) / duration;
        setProgress((position) =>
          id === "ambient" ? (position + delta) % 1 : Math.min(1, position + delta),
        );
        last = at;
      }
      handle = requestAnimationFrame(render);
    }
    const resume = () => {
      cancelAnimationFrame(handle);
      if (!document.hidden) {
        last = performance.now();
        handle = requestAnimationFrame(render);
      }
    };
    resume();
    document.addEventListener("visibilitychange", resume);
    return () => {
      document.removeEventListener("visibilitychange", resume);
      cancelAnimationFrame(handle);
    };
  }, [id, playing, blocked]);
  useEffect(() => {
    if (p === 1) setPlaying(false);
  }, [p]);
  const seek = (value: number) => {
    setPlaying(false);
    setProgress(sceneProgress(value));
  };
  const toggle = () => {
    if (p === 1) setProgress(0);
    setPlaying(!playing);
  };
  return { p, playing, seek, toggle };
}
