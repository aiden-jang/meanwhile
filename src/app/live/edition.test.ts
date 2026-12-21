import { describe, expect, it } from "vitest";
import { earthToday } from "./edition";
import { snapshotMoment } from "./moment";
import { sunElevation } from "../../geo/sun";
import { distanceKm } from "../../geo/sphere";
const day = 86400000;
const start = Date.UTC(2026, 11, 20);
const now = start + 18 * 3600000;
function quake(at: number, lon = -27.619, lat = 45.951) {
  return snapshotMoment({
    kind: "quake",
    place: "northern Mid-Atlantic Ridge",
    at,
    lon,
    lat,
    depthKm: 10,
    scale: "mww",
    source: "usgs",
    magnitude: 5.4,
    id: "us7000u7ea",
  });
}
describe("Earth today", () => {
  it("keeps the source time and the agency scale and orders stops by UTC", () => {
    const at = Date.parse("2026-12-20T08:56:45.246Z");
    const { stories } = earthToday(now, [quake(at)]);
    expect(stories).toHaveLength(3);
    expect(stories.find((s) => s.at === at)).toMatchObject({
      source: "USGS · mww · Recorded",
      name: "North Atlantic",
      title: "A quake at dawn.",
      row: "M5.4 in the North Atlantic",
    });
    expect(stories.map((s) => s.at)).toEqual(stories.map((s) => s.at).sort((a, b) => a - b));
  });
  it("never carries reports over midnight or includes future readings", () => {
    const fallback = earthToday(now, []);
    expect(earthToday(now, [quake(start - 1), quake(now + 1)])).toEqual(fallback);
    expect(earthToday(now, [snapshotMoment({ kind: "solar", at: now })])).toEqual(fallback);
    expect(earthToday(start, [quake(start)]).stories[0].at).toBe(start);
    expect(earthToday(start + day, [quake(now)]).stories.every((s) => s.source.includes("Calculated"))).toBe(
      true,
    );
  });
  it("separates a model forecast from a cyclone report with a lifetime peak", () => {
    const sky = snapshotMoment({ kind: "aurora", probability: 57, at: now, lon: -5, lat: 63 });
    const storm = snapshotMoment({
      kind: "storm",
      id: "1",
      name: "Sample",
      at: now,
      lon: 172,
      lat: -13,
      peakKmh: 100,
      source: null,
    });
    expect(earthToday(now, [sky]).stories.find((s) => s.at === now)?.body).toContain("57%");
    expect(earthToday(now, [sky, storm]).stories.find((s) => s.at === now)?.body).toContain(
      "over the life of the storm",
    );
  });
  it("calculates each UTC day's solar events across seasons, DST and the date line", () => {
    const problems: string[] = [];
    for (let n = 0; n < 366; n++) {
      const midnight = start + n * day;
      const { stories } = earthToday(midnight, []);
      for (const stop of stories) {
        const { lon, lat, at } = stop;
        const height = sunElevation(lon, lat, at);
        if (at < midnight || at >= midnight + day) problems.push("day " + stop.name + " " + n);
        if (stop.source.startsWith("Solar")) {
          if (height < sunElevation(lon, lat, at - 300000) || height < sunElevation(lon, lat, at + 300000))
            problems.push("noon " + stop.name);
        } else if (Math.abs(height + 0.833) > 0.01) problems.push(stop.name + " " + height);
      }
    }
    expect(problems).toEqual([]);
  });
  it("frames Pacific reports across the date line and avoids assigning the same city twice", () => {
    const { overview, stories } = earthToday(now, [quake(now, 179, -14)]);
    for (const stop of stories)
      expect(distanceKm(overview.lon, overview.lat, stop.lon, stop.lat)).toBeLessThan(7400);
    expect(new Set(stories.map((s) => s.name)).size).toBe(3);
  });
});
