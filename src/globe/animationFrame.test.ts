import { afterEach, expect, it, vi } from "vitest";
import { createAnimationFrame } from "./animationFrame";
import { orbitInterval } from "./landingRotation";

function display(fallback = false) {
  let next: FrameRequestCallback | undefined;
  const document = { hidden: false };
  vi.stubGlobal("document", document);
  vi.stubGlobal("window", {
    requestAnimationFrame(callback: FrameRequestCallback) {
      expect(next).toBeUndefined();
      next = callback;
      return 1;
    },
    cancelAnimationFrame() {
      next = undefined;
    },
    setTimeout,
    clearTimeout,
  });
  return {
    document,
    animation: createAnimationFrame(() => fallback),
    tick(now: number) {
      const callback = next;
      next = undefined;
      callback?.(now);
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("paces only subpixel orbits and never makes a slower display wait another refresh", () => {
  for (const [hz, degrees, draws] of [
    [60, 0.3, 30],
    [120, 0.3, 40],
    [30, 0.3, 30],
    [60, 0.04, 60],
  ] as const) {
    const { animation, tick } = display();
    const frames: boolean[] = [];
    function next(now: number, paced: boolean) {
      frames.push(paced);
      animation.request(next, now + orbitInterval(degrees));
    }
    animation.request(next, orbitInterval(degrees));
    for (let i = 1; i <= hz; i++) tick((1000 * i) / hz);
    expect(frames).toHaveLength(draws);
    expect(frames.every((paced) => paced === draws < hz)).toBe(true);
    animation.cancel();
  }
});

it("takes the next refresh on input and forgets skipped frames after cancellation", () => {
  const { animation, tick, document } = display();
  const draw = vi.fn();
  animation.request(draw, 23);
  tick(8);
  animation.watch();
  tick(16);
  expect(draw).toHaveBeenCalledWith(16, true);
  animation.request(draw, 40);
  tick(24);
  animation.cancel();
  tick(32);
  animation.request(draw);
  tick(40);
  expect(draw).toHaveBeenLastCalledWith(40, false);
  animation.request(draw);
  document.hidden = true;
  tick(48);
  expect(draw).toHaveBeenCalledTimes(2);
});

it("keeps a single owner when the archive fallback beats a stalled compositor", () => {
  vi.useFakeTimers();
  const { animation, tick } = display(true);
  const draw = vi.fn();
  animation.request(draw);
  animation.watch();
  vi.advanceTimersByTime(250);
  tick(300);
  expect(draw).toHaveBeenCalledOnce();
  animation.request(draw);
  tick(320);
  vi.advanceTimersByTime(250);
  expect(draw).toHaveBeenCalledTimes(2);
});
