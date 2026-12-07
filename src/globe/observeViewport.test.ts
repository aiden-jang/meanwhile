import { expect, it, vi } from "vitest";
import type { ObservationView } from "../app/observations/types";
import { drawLayerResize } from "./observeViewport";

it("repaints the landing and live layers synchronously when Back resizes the canvas", () => {
  const draw = vi.fn();
  const redraw = vi.fn();
  drawLayerResize("landing", draw, redraw);
  drawLayerResize({ kind: "map-layers", base: "landing", radar: null, observation: null }, draw, redraw);
  drawLayerResize({ kind: "map-layers", radar: null, observation: null }, draw, redraw);
  drawLayerResize(null, draw, redraw);
  expect(draw.mock.calls).toEqual([[true], [true], [true], [true]]);
  expect(redraw).not.toHaveBeenCalled();
  drawLayerResize("planetarium", draw, redraw);
  expect(redraw).toHaveBeenCalledOnce();
});

it("paints the registered field in the resize callback and schedules ordinary observations normally", () => {
  const draw = vi.fn();
  const redraw = vi.fn();
  const view: ObservationView = {
    kind: "observation",
    frame: { at: 0 },
    target: { lon: 0, lat: 0, zoom: 1 },
    image: null,
  };
  drawLayerResize({ ...view, surfaceKey: "lights-return" }, draw, redraw);
  drawLayerResize({ ...view, fromLiveLayers: true }, draw, redraw);
  expect(draw.mock.calls).toEqual([[true], [true]]);
  expect(redraw).not.toHaveBeenCalled();
  drawLayerResize(view, draw, redraw);
  expect(redraw).toHaveBeenCalledOnce();
  expect(draw).toHaveBeenCalledTimes(2);
});
