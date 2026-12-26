import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PassageCamera } from "../tonga/passageSurface";
import type { CameraState } from "../../globe/controlsTypes";
import type { LiveMoment } from "./moment";

const dwell = 8500;
const reducedMotion = "(prefers-reduced-motion: reduce)";
export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => matchMedia(reducedMotion).matches);
  useEffect(() => {
    const media = matchMedia(reducedMotion);
    const change = () => setReduced(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  return reduced;
}
type PlayState = "idle" | "playing" | "paused" | "finished";

export function flight(from: CameraState, lon: number, lat: number) {
  const dx = ((((lon - from.lon) % 360) + 540) % 360) - 180;
  const duration = 1300 + Math.abs(dx) * 6;
  let elapsed = 0;
  return (dt: number) => {
    elapsed += dt;
    const fraction = Math.min(1, elapsed / duration);
    const k = fraction ** 3 * (10 + fraction * (-15 + 6 * fraction));
    return {
      done: fraction === 1,
      pose: {
        lon: from.lon + dx * k,
        lat: from.lat + (lat - from.lat) * k,
        zoom: from.zoom + (1 - from.zoom) * k - 0.15 * Math.sin(k * Math.PI),
      },
    };
  };
}

export function useLiveTour(
  world: PassageCamera | null,
  moment: LiveMoment,
  hold: () => void,
  release: () => void,
  startIndex: number,
  aim?: { lon: number; lat: number },
  still = false,
) {
  const [index, setIndex] = useState(startIndex);
  const [mode, setMode] = useState<PlayState>("idle");
  const [manual, setManual] = useState(false);
  const reduced = useReducedMotion() || still;
  const [revision, reset] = useState(0);
  const pin = useRef<HTMLButtonElement>(null);
  const meter = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const travel = useRef<ReturnType<typeof flight> | null>(null);
  const first = useRef(true);
  const stopped = useRef(false);
  const point = moment.stops[index]!;
  const { lon, lat } = aim ?? point;
  const playing = mode === "playing";

  useLayoutEffect(() => {
    if (aim) setManual(false);
  }, [aim]);
  function go(i: number) {
    hold();
    setManual(false);
    if (i === 3) {
      setMode("finished");
      return;
    }
    if (mode === "finished") setMode("idle");
    setIndex((i + 3) % 3);
    reset((n) => n + 1);
  }
  function pause() {
    if (playing) {
      stopped.current = true;
      setMode("paused");
    }
  }
  function toggle() {
    if (playing) return pause();
    hold();
    if (manual && mode !== "finished") go(index);
    stopped.current = false;
    setMode(reduced ? "paused" : "playing");
    if (mode === "idle" || mode === "finished")
      requestAnimationFrame(() =>
        document.getElementById(reduced ? "live-next" : "live-toggle")?.focus({ preventScroll: true }),
      );
  }
  const exit = useCallback(() => {
    release();
    setMode("idle");
    setIndex(0);
    setManual(false);
    reset((n) => n + 1);
    requestAnimationFrame(() => document.getElementById("live-start")?.focus({ preventScroll: true }));
  }, [release]);

  useEffect(() => {
    if (reduced) setMode((m) => (m === "playing" ? "paused" : m));
  }, [reduced]);

  useLayoutEffect(() => {
    if (manual) return;
    stopped.current = false;
    progress.current = 0;
  }, [lon, lat, index, manual, revision]);

  useLayoutEffect(() => {
    travel.current = null;
    if (!world || manual) return;
    const from = world.controls.state();
    const y = lat * 0.72;
    const x = lon - 5;
    if (first.current || reduced || Math.hypot(x - from.lon, y - from.lat) < 0.01) {
      world.controls.setView({ lon: x, lat: y, zoom: 1 });
    } else travel.current = flight(from, x, y);
    first.current = false;
    world.wake();
  }, [world, lon, lat, reduced, manual, revision]);

  useLayoutEffect(() => {
    const node = pin.current;
    if (!world || !node) return;
    const project = () => {
      if (travel.current) {
        if (!node.hidden) node.hidden = true;
        return;
      }
      const p = world.controls.project(lon, lat);
      const box = document.getElementById("globe-view")?.getBoundingClientRect();
      const hidden =
        !p ||
        !box ||
        p.x < box.left + 20 ||
        p.x > box.right - 20 ||
        p.y < Math.max(58, box.top + 18) ||
        p.y > box.bottom - 18;
      if (node.hidden !== hidden) node.hidden = hidden;
      if (!p || hidden) return;
      node.style.left = p.x.toFixed(2) + "px";
      node.style.top = p.y.toFixed(2) + "px";
      node.toggleAttribute("data-flip", p.x > innerWidth - 150);
    };
    project();
    world.afterRender.add(project);
    return () => {
      world.afterRender.delete(project);
    };
  }, [world, lon, lat]);

  useLayoutEffect(() => {
    if (manual || mode === "finished") return;
    let last = 0,
      frame = 0;
    const paint = () =>
      meter.current?.style.setProperty(
        "--elapsed",
        mode === "idle" ? "1" : String(Math.max(0.035, progress.current / dwell)),
      );
    const step = (time: number) => {
      if (document.hidden || stopped.current) return;
      const dt = last ? Math.min(120, time - last) : 0;
      last = time;
      if (world && travel.current) {
        const { pose, done } = travel.current(dt);
        world.controls.setView(pose);
        if (done) travel.current = null;
        world.wake();
      } else if (playing) {
        progress.current += dt;
        paint();
        if (progress.current >= dwell) {
          if (index === 2) setMode("finished");
          else setIndex(index + 1);
          return;
        }
      }
      if (playing || travel.current) frame = requestAnimationFrame(step);
    };
    const resume = () => {
      last = 0;
      cancelAnimationFrame(frame);
      if (!document.hidden && (playing || travel.current)) frame = requestAnimationFrame(step);
    };
    paint();
    resume();
    document.addEventListener("visibilitychange", resume);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [world, lon, lat, index, manual, mode, playing, revision, reduced]);

  useLayoutEffect(() => {
    const canvas = world && document.querySelector("#globe-view canvas");
    const interrupt = () => {
      travel.current = null;
      hold();
      setManual(true);
      setMode((m) => (m === "playing" ? "paused" : m));
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mode !== "idle" && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        exit();
      } else if (
        canvas &&
        (e.target === canvas || e.target === document.body || e.target === canvas.closest("#globe-view")) &&
        /^(Arrow|[+=_0-])/.test(e.key)
      )
        interrupt();
    };
    const events = new AbortController();
    const options = { signal: events.signal, capture: true };
    canvas?.addEventListener("pointerdown", interrupt, options);
    canvas?.addEventListener("wheel", interrupt, options);
    window.addEventListener("keydown", key, options);
    return () => events.abort();
  }, [world, hold, mode, exit]);
  function replay() {
    go(0);
    toggle();
  }
  return { index, mode, replay, playing, manual, reduced, point, pin, meter, go, pause, toggle, exit };
}
