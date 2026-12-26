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
  resolution.resize(390, 415);
  resolution.resize(390, 415);
  resolution.resize(812, 310);
  device.devicePixelRatio = 1;
  resolution.resize(812, 310);
  expect(renderer.setDrawingBufferSize.mock.calls).toEqual([
    [390, 415, 2],
    [812, 310, 2],
    [812, 310, 1],
  ]);
  expect(marker.setPixelRatio.mock.calls).toEqual([[2], [2], [1]]);
});
