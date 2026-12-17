import { describe, expect, it } from "vitest";
import { argo, atlanticBottom, comparison, oceanSample, otherOcean, positionAt } from "./oceanSamples";
import { castStops } from "./aloha";
import { pacificMoment, readPacificPosition } from "./pacificMoment";
import { readStoryMoment, writeStoryMoment } from "../observations/storyMoment";
import { savedStationPoint } from "../visitor/savedStationPoint";
import { visitEvidence } from "../visitor/visitEvidence";
import { visitNote } from "../visitor/VisitShelf";
describe("Between oceans", () => {
  it.each([
    [514, "90", "23.73", "90", "6.66"],
    [655, "1,000", "3.93", "1,001", "3.90"],
  ] as const)(
    "finds the nearest Argo sample to position %d",
    (position, depth, temp, otherDepth, otherTemp) => {
      const here = oceanSample(position, false);
      const there = otherOcean(position, false);
      const sample = oceanSample(there, true);
      expect([here.depth, here.reading[1].toFixed(2)]).toEqual([depth, temp]);
      expect([sample.depth, sample.reading[1].toFixed(2)]).toEqual([otherDepth, otherTemp]);
      expect(otherOcean(there, true)).toBe(position);
    },
  );
  it("limits comparisons to measured water and preserves every available float sample", () => {
    expect(comparison(1000).gap).toBe("0.03");
    expect(argo.samples.length).toBeGreaterThan(500);
    expect(argo.samples.every((s) => oceanSample(positionAt(s.depth, true), true).meters === s.depth)).toBe(
      true,
    );
    expect(atlanticBottom).toBeLessThan(2000);
    expect(otherOcean(1000, false)).toBe(positionAt(1000, true));
    for (const stop of castStops)
      expect(positionAt(oceanSample(stop.position, false).meters, false)).toBe(stop.position);
  });
  it("restores the Atlantic profile with its own station, source, timestamp and depth", () => {
    const position = otherOcean(514, false);
    const moment = pacificMoment({ position, atlantic: true, profile: true }, false);
    const params = new URLSearchParams();
    writeStoryMoment(params, moment);
    const restored = readStoryMoment(params);
    expect(readPacificPosition(restored)).toEqual({
      position,
      profile: true,
      atlantic: true,
      section: false,
    });
    expect(restored?.at).toBe(argo.at);
    const visit = { id: "pacific", seen: 1, position: { moment } };
    expect(savedStationPoint(visit)).toMatchObject({ lon: argo.lon, lat: argo.lat });
    expect(visitNote(visit)).toContain("North Atlantic");
    expect(visitEvidence(visit).source).toContain("Argo");
  });
});
