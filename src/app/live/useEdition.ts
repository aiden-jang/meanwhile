import { useLayoutEffect, useRef } from "react";
import type { PassageCamera } from "../tonga/passageSurface";
import type { Edition } from "./edition";
import { flight } from "./useLiveTour";

export function useEdition(
  world: PassageCamera | null,
  edition: Edition,
  index: number,
  playing: boolean,
  reduced: boolean,
  visit: (index: number) => void,
  pause: () => void,
) {
  const markers = useRef<(HTMLButtonElement | null)[]>([]);
  const meter = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const travel = useRef<ReturnType<typeof flight> | null>(null);
  const story = edition.stories[index];
  useLayoutEffect(() => {
    const zone = document.querySelector(".frame[data-live-opening] .zones");
    if (zone) zone.scrollTop = 0;
    progress.current = 0;
    meter.current?.style.setProperty("--fraction", "0");
  }, [edition, index]);

  useLayoutEffect(() => {
    travel.current = null;
    if (!world) return;
    const target = story ? { lon: story.lon - 5, lat: story.lat * 0.8 } : edition.overview;
    if (reduced || !story) world.controls.setView({ ...target, zoom: 1 });
    else travel.current = flight(world.controls.state(), target.lon, target.lat);
    world.wake();
  }, [world, edition, index, story, reduced]);

  useLayoutEffect(() => {
    if (!world) return;
    const canvas = document.querySelector("#globe-view canvas");
    const project = () => {
      const bounds = canvas?.getBoundingClientRect();
      const { innerWidth: width, innerHeight: height } = window;
      const placed: { x: number; y: number }[] = [];
      markers.current.forEach((el, k) => {
        if (!el) return;
        const { lon, lat } = edition.stories[k];
        const p = world.controls.project(lon, lat, 1, bounds);
        const hidden = !p || p.y < 62 || p.x < 22 || p.x > width - 22 || p.y > height - 22;
        if (el.hidden !== hidden) el.hidden = hidden;
        if (!p || hidden) return;
        el.style.left = p.x + "px";
        el.style.top = p.y + "px";
        const near = placed.some((v) => Math.abs(v.y - p.y) < 36 && Math.abs(v.x - p.x) < 175);
        const flip = p.x > width - (width < 600 ? 125 : 200) || (near && p.x > 150) ? "1" : "0";
        if (el.dataset.flip !== flip) el.dataset.flip = flip;
        placed.push(p);
      });
    };
    project();
    world.afterRender.add(project);
    return () => {
      world.afterRender.delete(project);
    };
  }, [world, edition, index]);

  useLayoutEffect(() => {
    if (!story) return;
    let frame = 0,
      last = 0;
    const tick = (t: number) => {
      if (document.hidden) return;
      const dt = last ? t - last : 0;
      last = t;
      if (world && travel.current) {
        const { pose, done } = travel.current(dt);
        world.controls.setView(pose);
        if (done) travel.current = null;
        world.wake();
      }
      if (playing) {
        progress.current += dt;
        meter.current?.style.setProperty("--fraction", String(Math.min(1, progress.current / 10000)));
        if (progress.current >= 10000) {
          visit(index + 1);
          return;
        }
      }
      if (playing || travel.current) frame = requestAnimationFrame(tick);
    };
    function resume() {
      last = 0;
      cancelAnimationFrame(frame);
      if (!document.hidden && (playing || travel.current)) frame = requestAnimationFrame(tick);
    }
    function stop() {
      travel.current = null;
      pause();
    }
    const canvas = document.querySelector("#globe-view canvas");
    const events = new AbortController();
    const options = { signal: events.signal };
    canvas?.addEventListener("pointerdown", stop, options);
    canvas?.addEventListener("wheel", stop, options);
    document.addEventListener("visibilitychange", resume, options);
    resume();
    return () => {
      events.abort();
      cancelAnimationFrame(frame);
    };
  }, [world, story, playing, visit, pause, index]);
  return { markers, meter };
}
