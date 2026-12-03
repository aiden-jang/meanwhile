import { expect, it, vi } from "vitest";
import { drawLayerResize } from "./observeViewport";

it("repaints the landing synchronously when Back resizes the canvas", () => {
  const draw = vi.fn();
  const redraw = vi.fn();
  drawLayerResize("landing", draw, redraw);
  drawLayerResize({ kind: "map-layers", base: "landing", radar: null, observation: null }, draw, redraw);
  expect(draw.mock.calls).toEqual([[true], [true]]);
  expect(redraw).not.toHaveBeenCalled();
  drawLayerResize("planetarium", draw, redraw);
  expect(redraw).toHaveBeenCalledOnce();
});
