import { describe, expect, it } from "vitest";
import { playbackRange, timelinePosition } from "./playbackRange";

describe("story playback range", () => {
  it.each([
    [240, 1360, 800, 800, "50%"],
    [-1, 3, 0, 0, "25%"],
    [12, 12, 12, 12, "0%"],
    [240, 1360, 239, 240, "0%"],
    [240, 1360, 1400, 1360, "100%"],
  ] as const)(
    "keeps the native value and paint together from %i to %i at %i",
    (min, max, at, value, played) => {
      expect(playbackRange(at, max, min)).toMatchObject({ min, max, value, style: { "--played": played } });
    },
  );

  it("places landmarks on the same scale for fractional and out-of-range values", () => {
    expect(timelinePosition(0.125, 0, 0.5)).toBe(0.25);
    expect(timelinePosition(99, 0, 0.5)).toBe(1);
    expect(timelinePosition(-1, 0, 0.5)).toBe(0);
  });
});
