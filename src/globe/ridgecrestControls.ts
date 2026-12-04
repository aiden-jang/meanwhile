import type { Controls } from "./controls";
import { SURVEY_RASTER_RADIUS } from "./surveyLens";
import { projectionMoving } from "./morph";

const positions = new WeakMap<HTMLElement, { low: number; high: number }>();
export function radarLongitude(handle: HTMLElement, clientX: number) {
  const span = positions.get(handle);
  return span && span.high !== span.low ? (clientX - span.low) / (span.high - span.low) : undefined;
}

export function positionRidgecrestControls(root: Element, canvas: HTMLCanvasElement, controls: Controls) {
  const world = root.querySelector<HTMLElement>("[data-field-study=ridgecrest]");
  if (!world) return;
  const rect = world.getBoundingClientRect();
  const bounds = canvas.getBoundingClientRect();
  const moving = projectionMoving(controls.morph());
  for (const anchor of world.querySelectorAll<HTMLElement>("[data-field-lon]")) {
    const point = controls.project(
      Number(anchor.dataset["fieldLon"]),
      Number(anchor.dataset["fieldLat"]),
      SURVEY_RASTER_RADIUS,
      bounds,
    );
    const visible =
      point && point.x >= rect.left && point.x < rect.right && point.y > rect.top && point.y < rect.bottom;
    anchor.toggleAttribute("data-positioned", Boolean(visible && !moving));
    if (!point) continue;
    const x = point.x - rect.left,
      y = point.y - rect.top;
    anchor.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
    anchor.toggleAttribute("data-label-left", x > rect.width - (rect.width < 600 ? 152 : 242));
  }
  const scale = world.querySelector<HTMLElement>("[data-ridge-scale]");
  if (scale) {
    const latitude = 35.7;
    const west = controls.project(-117.58, latitude, SURVEY_RASTER_RADIUS, bounds);
    const east = controls.project(
      -117.58 + 5 / (111.195 * Math.cos((latitude * Math.PI) / 180)),
      latitude,
      SURVEY_RASTER_RADIUS,
      bounds,
    );
    if (west && east) scale.style.width = Math.abs(east.x - west.x).toFixed(1) + "px";
  }
  const handle = world.querySelector<HTMLElement>("[data-radar-edge]");
  if (!handle) return;
  const lat = 35.69;
  const project = (lon: number) => controls.project(lon, lat, SURVEY_RASTER_RADIUS, bounds)?.x;
  const low = project(Number(handle.dataset["west"])),
    high = project(Number(handle.dataset["east"]));
  if (low === undefined || high === undefined || moving) {
    handle.removeAttribute("data-positioned");
    return;
  }
  positions.set(handle, { low, high });
  const x = project(Number(handle.dataset["edgeLon"]));
  if (x === undefined) return;
  handle.toggleAttribute("data-positioned", true);
  handle.style.left = Math.max(22, Math.min(rect.width - 22, x - rect.left)) + "px";
}
