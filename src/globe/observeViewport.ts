import { isLocalView, type GlobePresentation } from "./presentationMode";
import { attachAnnotations } from "./annotationInput";
import type { Controls } from "./controls";

export function observeViewport(
  canvas: HTMLCanvasElement,
  globe: { resize: () => void; controls: Controls; foldCurtain: (complete: () => void) => boolean },
  redraw: () => void,
  wake: () => void,
  sleep: () => void,
): () => void {
  const detachAnnotations = attachAnnotations(canvas, globe.controls, wake, globe.foldCurtain);
  const visibility = () => (document.hidden ? sleep() : wake());
  document.addEventListener("visibilitychange", visibility);
  const observer = new ResizeObserver(() => {
    globe.resize();
    redraw();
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
  // A resize clears the WebGL buffer, so a held reading must paint before the panel moves.
  if (isLocalView(mode) && mode.kind === "observation" && mode.layerLocation) draw(true);
  else redraw();
}
