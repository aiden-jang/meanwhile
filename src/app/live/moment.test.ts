import { describe, expect, it } from "vitest";
import { makeMoment } from "./moment";
import { sunElevation } from "../../geo/sun";
import type { Reading } from "../../data/types";

const time = Date.parse("2026-12-20T08:56:45.246Z");
const reading: Reading = {
  id: "us7000u7ea",
  source: "usgs",
  kind: "earthquake",
  place: "northern Mid-Atlantic Ridge",
  time,
  receivedAt: time + 5000,
  magnitude: 5.4,
  scale: "mww",
  lon: -27.619,
  lat: 45.951,
  depthKm: 10,
};
describe("one moment around the globe", () => {
  it("ties all three clocks to origin time, including the subsolar point", () => {
    const { at, stops, recorded } = makeMoment({ now: time + 5000000, quake: { reading, key: "primary" } });
    expect(at).toBe(time);
    expect(recorded).toBe(true);
    expect(stops[0]).toMatchObject({
      name: "North Atlantic",
      tag: "M 5.4",
      clock: "08:56 UTC",
      source: "USGS · mww · Recorded",
      report: "primary",
    });
    expect(stops[0].description).toContain("dawn");
    expect(sunElevation(stops[1].lon, stops[1].lat, at)).toBeCloseTo(90, 4);
    expect(stops[2].clock).toBe("5:56 PM");
    expect(stops[2].note).toContain("17° below");
  });
  it("preserves the regional name and agency scale without inventing an unknown depth", () => {
    const { stops } = makeMoment({
      now: time + 60000,
      quake: {
        key: "other",
        reading: {
          ...reading,
          source: "emsc",
          scale: "mb",
          place: "NEAR THE EAST COAST OF HONSHU, JAPAN",
          depthKm: NaN,
        },
      },
    });
    expect(stops[0].name).toBe("Honshu");
    expect(stops[0].source).toContain("EMSC · mb");
    expect(stops[0].note).toContain("Depth not given");
    expect(stops[0].description).not.toContain("depth");
  });
  it("falls back to calculated skies without an eligible report", () => {
    const view = makeMoment({ now: time, quake: null });
    expect(view.recorded).toBe(false);
    expect(view.at).toBe(time);
    expect(view.stops[0].clock).toBe("3:56 AM");
    for (const stop of view.stops) {
      expect(stop.source).toMatch(/Calculated/);
      expect(stop.report).toBeUndefined();
    }
  });
});
