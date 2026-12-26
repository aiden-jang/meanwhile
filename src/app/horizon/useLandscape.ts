import { useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import type { Horizon, HorizonRenderer } from "./horizon";

export function useLandscape(
  story: Horizon,
  index: number,
  progress: number,
  compare: boolean,
  waiting: MutableRefObject<boolean>,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const marker = useRef<HTMLDivElement>(null);

  const [renderer, setRenderer] = useState<HorizonRenderer>();
  const [error, setError] = useState<Error>();
  const paint = useRef<() => void>();
  const size = useRef({ w: 0, h: 0 });
  if (error) throw error;

  useLayoutEffect(() => {
    let live = true;
    let scene: HorizonRenderer | undefined;
    story.create().then(
      (result) => {
        if (!live) return result.dispose();
        scene = result;
        setRenderer(result);
      },
      (cause: unknown) => {
        if (live) setError(cause instanceof Error ? cause : new Error("Could not open the sky."));
      },
    );
    return () => {
      live = false;
      scene?.dispose();
    };
  }, [story]);
  useLayoutEffect(() => {
    const surface = canvas.current;
    if (!surface || !renderer) return;
    const ctx = surface.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas unavailable");
    let w = 0,
      h = 0;
    const resize = () => {
      const width = surface.clientWidth,
        height = surface.clientHeight;
      if (!width || !height || (w === width && h === height)) return;
      w = width;
      h = height;
      size.current = { w, h };
      const ratio = Math.min(window.devicePixelRatio, w < 700 ? 2 : 1.5, Math.sqrt(2500000 / (w * h)));
      surface.width = Math.round(w * ratio);
      surface.height = Math.round(h * ratio);
      ctx.setTransform(surface.width / w, 0, 0, surface.height / h, 0, 0);
      paint.current?.();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    resize();
    return () => observer.disconnect();
  }, [renderer]);
  useLayoutEffect(() => {
    if (!renderer) return;
    const surface = canvas.current!;
    const ctx = surface.getContext("2d")!;
    paint.current = () => {
      const { w, h } = size.current;
      if (!w || !h) return;
      ctx.save();
      const point = renderer.draw(ctx, w, h, index, progress, compare);
      ctx.restore();
      const mark = marker.current;
      if (mark) {
        mark.hidden = point.visible === false;
        mark.style.transform = "translate3d(" + point.x + "px," + point.y + "px,0)";
        if (story.id === "midnight") mark.style.setProperty("--room", w - point.x + "px");
      }
      waiting.current = false;
    };
    paint.current();
    return () => {
      paint.current = undefined;
    };
  }, [story, renderer, index, progress, compare, waiting]);
  return { canvas, marker, ready: !!renderer };
}
