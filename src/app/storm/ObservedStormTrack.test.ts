import { expect, it } from "vitest";
import { projectObservedTrack } from "./ObservedStormTrack";

it("plots a north-eastward track continuously across the date line", () => {
  const [first, crossing, last] = projectObservedTrack([
    { lon: 179, lat: 1 },
    { lon: -180, lat: 2 },
    { lon: -179, lat: 3 },
  ]);
  expect(first!.x).toBeLessThan(crossing!.x);
  expect(crossing!.x).toBeLessThan(last!.x);
  expect(first!.y).toBeGreaterThan(crossing!.y);
  expect(crossing!.y).toBeGreaterThan(last!.y);
  expect(last!.x - first!.x).toBeCloseTo((first!.y - last!.y) * Math.cos((2 * Math.PI) / 180));
});

it("fits single-axis tracks and omits stationary or missing tracks", () => {
  const start = { lon: 155, lat: -8 };
  const [first, last] = projectObservedTrack([start, { lon: 155, lat: -10 }]);
  expect(first!.x).toBe(last!.x);
  expect(first!.y).toBeLessThan(last!.y);
  expect(projectObservedTrack([start, start])).toEqual([]);
  expect(projectObservedTrack([start, { lon: NaN, lat: -8 }])).toEqual([]);
});
