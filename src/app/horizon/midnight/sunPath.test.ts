import { describe, expect, test } from "vitest";
import { solarHour, sunElevation } from "../../../geo/sun";
import { midnightDates, midnightPosition, midnightReading, midnightSite } from "./index";

describe("the midnight passage at Tromsø", () => {
  test.each(midnightDates.map((night, index) => ({ ...night, index })))(
    "$label stays on one eight-hour clock with north at its midpoint",
    ({ index, start, end }) => {
      expect(end - start).toBe(8 * 3_600_000);
      const crossing = midnightReading(index, 0.5);
      expect(crossing.at).toBe((start + end) / 2);
      const hour = solarHour(midnightSite.lon, crossing.at);
      expect(Math.min(hour, 24 - hour)).toBeLessThan(1e-5);
      expect(midnightReading(index, 0).azimuth).toBeGreaterThan(270);
      expect(midnightReading(index, 1).azimuth).toBeLessThan(90);
      let last = -1;
      for (let i = 0; i <= 96; i++) {
        const { at, altitude } = midnightReading(index, i / 96);
        const { x, y, visible } = midnightPosition(390, 844, index, i / 96);
        expect(altitude).toBeCloseTo(sunElevation(midnightSite.lon, midnightSite.lat, at), 6);
        expect(visible).toBe(altitude >= 0);
        expect(x).toBeGreaterThan(last);
        expect(x).toBeLessThan(390);
        if (visible) expect(y).toBeLessThan(0.57 * 844);
        last = x;
      }
    },
  );

  test("the June Sun stays above the horizon while May and August cross it twice", () => {
    for (const [index, low] of [3.1, -2.8, -8.2].entries()) {
      expect(midnightReading(index, 0.5).altitude).toBeCloseTo(low, 1);
      expect(midnightReading(index, 0).altitude).toBeGreaterThan(0);
      expect(midnightReading(index, 1).altitude).toBeGreaterThan(0);
    }
  });
});
