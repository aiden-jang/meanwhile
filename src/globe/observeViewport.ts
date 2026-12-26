import { isLocalView, liveLayerView, type GlobePresentation } from "./presentationMode";
import { attachAnnotations } from "./annotationInput";
import type { Controls } from "./controls";

export function observeViewport(
  canvas: HTMLCanvasElement,
  globe: { resize: () => boolean; controls: Controls; foldCurtain: (complete: () => void) => boolean },
  redraw: () => void,
  wake: () => void,
  sleep: () => void,
): () => void {
  const detachAnnotations = attachAnnotations(canvas, globe.controls, wake, globe.foldCurtain);
  const visibility = () => (document.hidden ? sleep() : wake());
  document.addEventListener("visibilitychange", visibility);
  const observer = new ResizeObserver(() => {
    // The first notification often repeats the dimensions we just fitted at mount.
    if (globe.resize()) redraw();
  });
  if (canvas.parentElement) observer.observe(canvas.parentElement);
  return () => {
    detachAnnotations();
    observer.disconnect();
    document.removeEventListener("visibilitychange", visibility);
  };
}

export function drawLayerResize(
  mode: GlobePresentation,
  draw: (immediate: boolean) => void,
  redraw: () => void,
) {
  // Resizing clears the WebGL buffer before a landing, held reading or field view is composited.
  if (
    mode === "featured" ||
    mode === "landing" ||
    mode === null ||
    liveLayerView(mode) ||
    (isLocalView(mode) &&
      mode.kind === "observation" &&
      (mode.fromLiveLayers || mode.layerLocation || mode.surfaceKey !== undefined))
  )
    draw(true);
  else redraw();
}
