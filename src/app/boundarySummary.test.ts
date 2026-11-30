import { expect, it } from "vitest";
import { createStore } from "../data/store";
import type { Filters, Reading } from "../data/types";
import { toSegments } from "../geo/boundaryDistance";
import { boundarySummary, cachedBoundaryDistance } from "./boundarySummary";

it("updates the distance and near-boundary share when the preferred location moves", () => {
  const segments = toSegments([
    [
      [-1, 0],
      [1, 0],
    ],
  ]);
  const distance = cachedBoundaryDistance(segments);
  const store = createStore();
  const time = Date.UTC(2026, 6, 4);
  const filters: Filters = { minMagnitude: 2, windowMs: 60_000, sources: new Set(["usgs", "emsc"]) };
  const reading: Reading = {
    source: "emsc",
    id: "initial",
    magnitude: 5,
    scale: "mw",
    lon: 0,
    lat: 1,
    depthKm: 20,
    time,
    receivedAt: time + 100,
    place: "Test Centre",
    kind: "earthquake",
  };
  const { quake } = store.ingest(reading);
  const nearShare = () => boundarySummary(store, filters, time + 1000, distance).parts?.percent;
  expect(distance(quake)).toBeCloseTo(111.2, 0);
  expect(nearShare()).toBe(0);

  const preferred: Reading = { ...reading, source: "usgs", id: "preferred", lat: 0.8 };
  expect(store.ingest(preferred).quake).toBe(quake);
  expect(distance(quake)).toBeCloseTo(89, 0);
  expect(nearShare()).toBe(100);

  expect(store.ingest({ ...preferred, lat: 1.1 }).quake).toBe(quake);
  expect(distance(quake)).toBeCloseTo(122.3, 0);
  expect(nearShare()).toBe(0);
});
