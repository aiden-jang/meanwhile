import { describe, expect, it } from "vitest";
import { alohaReading, castStops, deepestPressure, profilePoint } from "./aloha";
import { pacificMoment, readPacificPosition, underwaterStart } from "./pacificMoment";

describe("Station ALOHA cast", () => {
  it("keeps the recorded pressure and temperature distinct from the displayed depth", () => {
    const held = alohaReading(917);
    expect(held.depth).toBe("3,690");
    expect(held.reading[0]).toBe(3750);
    expect(held.reading[1].toFixed(2)).toBe("1.47");
    const [x0, y0] = profilePoint(0, 25);
    const [x, y] = profilePoint(held.reading[0], held.reading[1]);
    const [end] = profilePoint(deepestPressure, 1);
    expect((x - x0) / (end - x0)).toBeCloseTo(3750 / deepestPressure, 6);
    expect(y).toBeGreaterThan(y0);
  });

  it("lands each kilometre marker within the precision of the scrubber", () => {
    expect(castStops.map(({ name }) => name)).toEqual(["Surface", "1 km", "2 km", "3 km", "4 km", "Bottom"]);
    for (const [i, stop] of castStops.entries()) {
      const target = Math.min(i * 1000, 4720);
      expect(Math.abs(alohaReading(stop.position).meters - target)).toBeLessThan(6);
    }
  });

  it("restores the close-up or geographic section with the sheet held at the original depth", () => {
    for (const section of [false, true]) {
      for (const profile of [false, true]) {
        const view = { position: 917, section, profile };
        const moment = pacificMoment(view, true);
        expect(moment.map).toBe(true);
        expect(readPacificPosition(moment)).toEqual(view);
      }
    }
    const moment = pacificMoment({ position: underwaterStart - 1, section: true, profile: true }, false);
    expect(readPacificPosition(moment)).toEqual({
      position: underwaterStart - 1,
      section: false,
      profile: false,
    });
  });
});
