import type { WebGLRenderer } from "three";
import { createFrameBudget } from "./frameBudget";
import { createCanvasClip } from "./visibleCanvas";

export function createRenderResolution(
  renderer: WebGLRenderer,
  markers: readonly { setPixelRatio: (ratio: number) => void }[],
  canvas: HTMLCanvasElement,
) {
  const clip = createCanvasClip(renderer, canvas);
  const budget = createFrameBudget();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0,
    height = 0,
    pixelRatio = 0;
  function apply(nextWidth = width, nextHeight = height) {
    const ratio = Math.max(1, Math.min(window.devicePixelRatio || 1, 2) * budget.scale());
    if (width === nextWidth && height === nextHeight && pixelRatio === ratio) return false;
    width = nextWidth;
    height = nextHeight;
    pixelRatio = ratio;
    // setPixelRatio also resizes and clears the canvas, even at the same size.
    renderer.setDrawingBufferSize(width, height, ratio);
    for (const marker of markers) marker.setPixelRatio(ratio);
    return true;
  }
  return {
    resize: apply,
    frame(full = false, paced = false) {
      // A deliberately skipped refresh is not evidence of GPU pressure.
      if (width && height && budget.sample(performance.now(), reduced.matches, paced || document.hidden))
        apply();
      return clip(full);
    },
  };
}
