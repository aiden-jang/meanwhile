import type { RadarScan } from "../../sources/radar";
import { isGlobalRadar, type RadarView } from "./radarCamera";

let held: { scan: RadarScan; global: boolean; image?: HTMLCanvasElement } | undefined;

export function holdRadarScan(view: RadarView) {
  if (!view.scan) return;
  const global = isGlobalRadar(view.region);
  if (held?.global !== global || held.scan.at !== view.scan.at) held = { scan: view.scan, global };
  if (held.image || !view.image || view.at !== view.scan.at) return;
  const image = document.createElement("canvas");
  image.width = view.image.width;
  image.height = view.image.height;
  const context = image.getContext("2d");
  if (!context) return;
  // The player closes its bitmaps on unmount. Keep just the selected image across stops.
  context.drawImage(view.image, 0, 0);
  held.image = image;
}

export function readHeldRadarScan(global: boolean, at: number | undefined) {
  return held && held.global === global && held.scan.at === at ? held : undefined;
}
