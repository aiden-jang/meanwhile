import { afterEach, expect, it, vi } from "vitest";
import { createPlateReveal } from "./plateReveal";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function scene(visible: boolean, matches = false) {
  vi.useFakeTimers();
  vi.stubGlobal("window", { setTimeout, clearTimeout });
  const plates = { visible: vi.fn(() => visible), reveal: vi.fn(), orderFrom: vi.fn() };
  const origins = vi.fn(() => [{ lon: 2, lat: 5 }]);
  const wake = vi.fn();
  const motion = { matches } as MediaQueryList;
  const reveal = createPlateReveal(plates, motion, origins, wake);
  return { plates, reveal, origins, wake };
}

it("prepares hidden plates for Explore without sorting the feed or starting a render loop", () => {
  const { plates, reveal, wake, origins } = scene(false);
  vi.advanceTimersByTime(8000);
  expect(plates.reveal).toHaveBeenLastCalledWith(1);
  expect(origins).not.toHaveBeenCalled();
  expect(wake).not.toHaveBeenCalled();
  plates.visible.mockReturnValue(true);
  expect(reveal.step(0.01)).toBe(false);
});

it("runs only one reveal and finishes it on leaving the layer", () => {
  const { plates, reveal, wake } = scene(true);
  reveal.start();
  expect(reveal.step(0.75)).toBe(true);
  expect(plates.reveal).toHaveBeenLastCalledWith(0.5);
  plates.visible.mockReturnValue(false);
  expect(reveal.step(0.1)).toBe(false);
  expect(plates.reveal).toHaveBeenLastCalledWith(1);
  vi.advanceTimersByTime(8000);
  expect(plates.orderFrom).toHaveBeenCalledOnce();
  expect(wake).toHaveBeenCalledOnce();
});

it("leaves no delayed work after teardown or under reduced motion", () => {
  const { reveal, wake } = scene(true);
  reveal.dispose();
  expect(vi.getTimerCount()).toBe(0);
  expect(wake).not.toHaveBeenCalled();
  const quiet = scene(true, true);
  expect(quiet.plates.reveal).toHaveBeenCalledWith(1);
  expect(vi.getTimerCount()).toBe(0);
});
