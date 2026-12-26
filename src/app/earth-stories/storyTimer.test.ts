import { expect, test } from "vitest";
import { createStoryTimer } from "./storyTimer";

test("a camera keeps its fractional progress between readings and lands on the requested stop", () => {
  const timer = createStoryTimer(0);
  const tick = (at: number) => timer.tick(at, 1, false, 0.01, "sampled");
  expect(tick(0)).toBeUndefined();
  expect(tick(20)).toBeCloseTo(0.2);
  expect(tick(50)).toBeUndefined();
  expect(tick(90)).toBeCloseTo(0.9);
  expect(tick(100)).toBe(1);
});

test("a slow orbital pass publishes each visible frame once without losing intermediate time", () => {
  const timer = createStoryTimer(3);
  const readings: number[] = [];
  for (let at = 0; at <= 2_250; at += 10) {
    const next = timer.tick(at, 7, false, 1 / 100, "frames", () => 100 / 550);
    if (next !== undefined) readings.push(next);
    if (next === 7) break;
  }
  expect(readings).toEqual([4, 5, 6, 7]);
});

test("loading, hidden time and a manual seek cannot skip ahead on the next reading", () => {
  const timer = createStoryTimer(0);
  const tick = (at: number, waiting = false) => timer.tick(at, 10, waiting, 0.001, "elapsed");
  tick(0);
  expect(tick(300)).toBeCloseTo(0.3);
  expect(tick(2_300, true)).toBeUndefined();
  expect(tick(2_400)).toBeCloseTo(0.4);
  timer.resetTime();
  expect(tick(120_000)).toBeUndefined();
  expect(tick(120_100)).toBeCloseTo(0.5);
  timer.seek(2);
  expect(tick(125_000)).toBeUndefined();
  expect(tick(125_100)).toBeCloseTo(2.1);
});

test("sampled camera movement caps the jump after a long frame", () => {
  const timer = createStoryTimer(0);
  timer.tick(0, 5, false, 0.01, "sampled");
  expect(timer.tick(800, 5, false, 0.01, "sampled")).toBe(1);
});

test("panoramas keep sub-minute progress and wait for the sky before advancing", () => {
  const timer = createStoryTimer(0);
  const tick = (at: number, waiting = false) => timer.tick(at, 1, waiting, 0.01, "panorama");
  expect(tick(0)).toBeUndefined();
  expect(tick(60, true)).toBeUndefined();
  expect(tick(76)).toBeCloseTo(0.16);
  expect(tick(92)).toBeUndefined();
  expect(tick(108)).toBeCloseTo(0.48);
  expect(tick(160)).toBe(1);
});
