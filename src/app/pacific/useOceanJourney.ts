import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { clamp, ease, mix } from "./aloha";
import { otherOcean, positionAt } from "./oceanSamples";
import type { attachPacificCast } from "./pacificCamera";
import type { PacificPosition } from "./pacificMoment";

type Leg = { to: number; duration: number; cross?: boolean };
type Camera = ReturnType<typeof attachPacificCast>;
export function useOceanJourney(
  live: RefObject<PacificPosition>,
  camera: RefObject<Camera | null>,
  seek: (n: number, atlantic: boolean) => void,
) {
  const frame = useRef(0);
  const resume = useRef<() => void>();
  const [playback, setPlayback] = useState<"playing" | "paused" | "idle">("idle");
  const [crossing, setCrossing] = useState(false);
  const returning = useRef<number>();
  useLayoutEffect(() => () => cancelAnimationFrame(frame.current), []);
  function stop() {
    cancelAnimationFrame(frame.current);
    resume.current = undefined;
    setPlayback("idle");
    setCrossing(false);
  }
  function play(legs: Leg[], guided = false, done?: () => void) {
    stop();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (guided || (!reduced && legs.some((leg) => leg.cross))) setPlayback("playing");
    function next() {
      const leg = legs.shift();
      const view = live.current;
      if (!leg || !view) {
        stop();
        done?.();
        return;
      }
      const a = !!view.atlantic;
      const start = view.position;
      if (leg.cross) setCrossing(true);
      else if (guided && leg.to === 0 && start >= 482) camera.current?.arrive(a);
      let delivered = false;
      let elapsed = 0,
        previous = performance.now();
      function tick(now: number) {
        if (!leg) return;
        elapsed += Math.min(100, now - previous);
        previous = now;
        const t = reduced ? 1 : clamp(elapsed / leg.duration);
        const s = ease(0, 1, t);
        if (!delivered && leg.cross) {
          if (t < 1) camera.current?.cross(a ? 1 - s : s);
          else {
            camera.current?.arrive(!a);
            seek(0, !a);
            setCrossing(false);
          }
        } else if (!delivered && (t === 1 || start !== leg.to)) seek(mix(start, leg.to, s), a);
        delivered = t === 1;
        if (t === 1 && (!guided || !reduced || elapsed >= leg.duration)) next();
        else frame.current = requestAnimationFrame(tick);
      }
      resume.current = () => {
        previous = performance.now();
        frame.current = requestAnimationFrame(tick);
      };
      if (reduced && !guided) tick(previous);
      else resume.current();
    }
    next();
  }
  function jump(target: number, done?: () => void) {
    const delta = Math.abs(target - (live.current?.position ?? 0));
    if (!delta) {
      stop();
      done?.();
      return;
    }
    play([{ to: target, duration: 480 + delta * (done ? 1.2 : 1.25) }], false, done);
  }
  function cross() {
    const view = live.current!;
    const a = !!view.atlantic;
    const target = otherOcean(view.position, a);
    const destination =
      a && returning.current !== undefined && otherOcean(returning.current, false) === view.position
        ? returning.current
        : target;
    if (!a) returning.current = view.position;
    camera.current?.arrive(a);
    play([
      { to: 0, duration: 2100 },
      { to: 0, duration: 2050, cross: true },
      { to: destination, duration: 2300 },
    ]);
  }
  function toggle() {
    if (playback === "playing") {
      cancelAnimationFrame(frame.current);
      setPlayback("paused");
      return;
    }
    if (playback === "paused") {
      setPlayback("playing");
      resume.current?.();
      return;
    }
    const a = !!live.current?.atlantic;
    const legs: Leg[] = [];
    if (a) legs.push({ to: 0, duration: 1700 }, { to: 0, cross: true, duration: 1900 });
    if (!a && live.current?.position) legs.push({ to: 0, duration: 1400 });
    for (const [to, duration] of [
      [435, 3200],
      [435, 950],
      [514, 1800],
      [514, 2000],
      [655, 2550],
      [655, 2700],
    ])
      legs.push({ to, duration });
    legs.push(
      { to: 0, duration: 2350 },
      { to: 0, duration: 2300, cross: true },
      { to: positionAt(1000, true), duration: 3000 },
      { to: positionAt(1000, true), duration: 2200 },
      { to: positionAt(90, true), duration: 3100 },
    );
    returning.current = 655;
    play(legs, true);
  }
  return { stop, jump, cross, toggle, playback, crossing };
}
