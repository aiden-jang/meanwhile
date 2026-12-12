import { cellSizeDeg } from "./cluster";
import type { Globe } from "./scene";

export function createEventZoom(
  globe: Pick<Globe, "setMarkZoom" | "beginRegroup">,
  sync: (zoom: number, now: number) => void,
) {
  let previous: number | undefined;
  let clock: number;
  function refresh(zoom: number, now: number) {
    if (zoom !== previous) globe.setMarkZoom(zoom);
    previous = zoom;
    clock = now;
    sync(zoom, now);
  }

  return {
    refresh,
    move(zoom: number, now: number, reduced: boolean) {
      if (zoom === previous) return;
      if (previous === undefined) return refresh(zoom, now);
      const from = cellSizeDeg(previous);
      const to = cellSizeDeg(zoom);
      // Even a tiny final step can cross the cutoff and separate a cluster.
      if (Math.abs(zoom - previous) <= 0.001 && (from === 0) === (to === 0)) return;
      if (from !== to) globe.beginRegroup(reduced);
      if (from !== to || clock !== now) return refresh(zoom, now);
      // Hazard glyphs still resize when earthquakes are already drawn individually.
      previous = zoom;
      globe.setMarkZoom(zoom);
    },
  };
}
