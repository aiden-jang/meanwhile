import { afterEach, expect, test, vi } from "vitest";
import { createRenderResolution } from "./renderResolution";

afterEach(() => vi.unstubAllGlobals());

test("size and density change together without clearing a held frame at the same size", () => {
  const device = { devicePixelRatio: 3, matchMedia: () => ({ matches: false }) };
  vi.stubGlobal("window", device);
  const canvas = { closest: () => null } as unknown as HTMLCanvasElement;
  const renderer = { setDrawingBufferSize: vi.fn() };
  const marker = { setPixelRatio: vi.fn() };
  const resolution = createRenderResolution(renderer as never, [marker], canvas);
  expect(resolution.resize(390, 415)).toBe(true);
  expect(resolution.resize(390, 415)).toBe(false);
  expect(resolution.resize(812, 310)).toBe(true);
  device.devicePixelRatio = 1;
  expect(resolution.resize(812, 310)).toBe(true);
  expect(renderer.setDrawingBufferSize.mock.calls).toEqual([
    [390, 415, 2],
    [812, 310, 2],
    [812, 310, 1],
  ]);
  expect(marker.setPixelRatio.mock.calls).toEqual([[2], [2], [1]]);
});

test("deliberately paced orbits preserve density while sustained unplanned gaps still adapt", () => {
  const device = { devicePixelRatio: 2, matchMedia: () => ({ matches: false }) };
  vi.stubGlobal("window", device);
  vi.stubGlobal("document", { hidden: false });
  let now = 0;
  vi.stubGlobal("performance", { now: () => now });
  const canvas = { closest: () => null } as unknown as HTMLCanvasElement;
  const renderer = { setDrawingBufferSize: vi.fn(), setScissorTest: vi.fn() };
  const resolution = createRenderResolution(renderer as never, [], canvas);
  resolution.resize(390, 415);
  for (let i = 0; i < 240; i++) {
    now = ((i + 1) * 1000) / 30;
    resolution.frame(true, true);
  }
  expect(renderer.setDrawingBufferSize).toHaveBeenCalledOnce();
  for (let i = 0; i < 24; i++) {
    now += 50;
    resolution.frame(true);
  }
  expect(renderer.setDrawingBufferSize).toHaveBeenLastCalledWith(390, 415, 1.6);
});
