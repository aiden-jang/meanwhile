import type { Group } from "three";
import { hawaiiDistance } from "../app/discovery/hawaiiPlaces";
import type { Controls } from "./controlsTypes";
import { createHawaiiDiscovery } from "./hawaiiDiscovery";

export function createHawaiiRelief(
  canvas: HTMLCanvasElement,
  controls: Controls,
  spin: Group,
  morph: { value: number },
) {
  const islands = createHawaiiDiscovery(canvas, controls);
  let relief: ReturnType<typeof import("../app/pacific/pacificRelief").attachPacificRelief> | undefined;
  let loading = false;
  let disposed = false;
  return {
    draw(target: { lon: number; lat: number } | undefined, zoom: number, coastalRecord: boolean) {
      const exploring = islands.place();
      const surveying = target && hawaiiDistance(target.lon, target.lat) < 3;
      // The broad island-chain raster runs out of detail before the harbor survey reaches its final lens.
      const chainVisibility = coastalRecord ? 1 - Math.min(1, Math.max(0, (zoom - 2) / 6)) : 1;
      const opacity = exploring || surveying ? Math.min(0.92, Math.max(0, (28 - zoom) / 16)) : 0;
      if (opacity && !loading) {
        loading = true;
        void import("../app/pacific/pacificRelief")
          .then(({ attachPacificRelief }) => {
            if (!disposed)
              relief = attachPacificRelief(
                {
                  spin,
                  morph,
                  wake: () => canvas.dispatchEvent(new CustomEvent("scene-annotation")),
                },
                true,
              );
          })
          .catch(() => {});
      }
      relief?.show(opacity * chainVisibility);
    },
    dispose() {
      disposed = true;
      relief?.dispose();
      islands.dispose();
    },
  };
}
