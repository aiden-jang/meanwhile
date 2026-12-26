import { afterEach, expect, it, vi } from "vitest";
import { skyCities } from "../tonight/cities";
import { evening, skyReading } from "./evening";
import { skyFrame, watchSky } from "./paintSky";
import { SkyLayers } from "./skyLayers";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("keeps a full Moon and compass above the planner date when the events list scrolls", () => {
  for (const [w, h, caption] of [
    [320, 710, 215],
    [375, 725, 251],
    [667, 690, 215],
    [390, 844, 317],
    [760, 1300, 335],
  ]) {
    const { phone, base } = skyFrame(w, h, caption);
    expect(phone).toBe(true);
    expect(base + 24).toBeLessThanOrEqual(caption);
    expect(base - 57).toBeGreaterThan(64);
    expect(base).toBeGreaterThan(109);
  }
});
it("uses the desktop layout alongside the caption and preserves the original postcard framing", () => {
  expect(skyFrame(768, 1024, 100)).toEqual({ phone: false, base: 1024 * 0.7 });
  expect(skyFrame(540, 960)).toEqual({ phone: true, base: 960 * 0.415 });
  expect(skyFrame(820, 1024)).toEqual({ phone: true, base: 1024 * 0.415 });
});

it("coalesces slider and resize changes without postponing the requested sky frame", () => {
  const city = skyCities[0];
  const now = Date.UTC(2026, 11, 21, 18);
  const night = evening(city, now);
  const view = vi.fn(() => ({ city, when: now, reading: skyReading(night, now, "", null, now), trail: [] }));
  const request = vi.fn((_callback: FrameRequestCallback) => 42);
  const cancel = vi.fn();
  const disconnect = vi.fn();
  let resize!: () => void;
  vi.stubGlobal("requestAnimationFrame", request);
  vi.stubGlobal("cancelAnimationFrame", cancel);
  vi.stubGlobal("window", { devicePixelRatio: 2 });
  vi.stubGlobal("document", { createElement: () => ({}) });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe = vi.fn();
      disconnect = disconnect;
    },
  );
  const canvas = {
    clientWidth: 390,
    clientHeight: 844,
    getContext: () => null,
  } as unknown as HTMLCanvasElement;
  const sky = watchSky(canvas, [], view);
  resize();
  sky.draw();
  sky.draw();
  expect(request).toHaveBeenCalledTimes(1);
  expect(cancel).not.toHaveBeenCalled();
  expect(view).not.toHaveBeenCalled();
  request.mock.calls[0][0](123);
  expect(view).toHaveBeenCalledOnce();
  expect(canvas.width).toBe(Math.floor(390 * 1.65));
  resize();
  expect(request).toHaveBeenCalledTimes(2);
  sky.dispose();
  expect(disconnect).toHaveBeenCalledOnce();
  expect(cancel).toHaveBeenCalledWith(42);
});

it("reuses only the current skyline and lunar surface and releases both on close", () => {
  const sheets: { width: number; height: number }[] = [];
  vi.stubGlobal("document", {
    createElement: () => {
      const sheet = { width: 0, height: 0, getContext: () => ({ setTransform: vi.fn() }) };
      sheets.push(sheet);
      return sheet;
    },
  });
  const pen = {
    canvas: { width: 2400 },
    getTransform: () => ({ a: -39 }),
    save: vi.fn(),
    restore: vi.fn(),
    resetTransform: vi.fn(),
    drawImage: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
  const layers = new SkyLayers();
  const buildings = vi.fn(),
    terrain = vi.fn();
  for (const city of ["Seoul", "Seoul", "Tokyo"]) {
    layers.horizon(pen, city, 1500, 590, 1.6, buildings);
    layers.moon(pen, terrain);
  }
  expect(buildings).toHaveBeenCalledTimes(2);
  expect(terrain).toHaveBeenCalledOnce();
  layers.horizon(pen, "Tokyo", 1500, 630, 1.6, buildings);
  expect(buildings).toHaveBeenCalledTimes(3);
  expect(sheets).toHaveLength(2);
  expect(Math.max(...sheets.map(({ width, height }) => width * height))).toBeLessThan(1_000_000);
  layers.dispose();
  expect(sheets.every(({ width, height }) => width === 0 && height === 0)).toBe(true);
});
