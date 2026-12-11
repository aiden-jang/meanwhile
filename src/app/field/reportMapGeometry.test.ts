import { describe, expect, it } from "vitest";
import { reportMapFrame, reportMapLine } from "./reportMapGeometry";

describe("report locator", () => {
  it("keeps the selected position and its halo within the regional and world maps at the poles and date line", () => {
    for (const [width, height] of [
      [370, 320],
      [880, 480],
    ]) {
      for (const world of [false, true]) {
        for (const [lon, lat] of [
          [-180, 90],
          [180, -90],
          [0, 0],
          [179, 70],
        ]) {
          const frame = reportMapFrame(lon, lat, width, height, world);
          expect(frame.markerX).toBeGreaterThanOrEqual(13);
          expect(frame.markerX).toBeLessThanOrEqual(width - 13);
          expect(frame.markerY).toBeGreaterThanOrEqual(13);
          expect(frame.markerY).toBeLessThanOrEqual(height - 13);
          if (!world) expect(frame.markerX).toBeCloseTo(width / 2);
        }
      }
    }
  });
  it("continues observed tracks across both edges without drawing across the entire world", () => {
    expect(
      reportMapLine([
        [179, 1],
        [-179, 3],
      ]),
    ).toBe("M179.000,-1.000L180.000,-2.000M-180.000,-2.000L-179.000,-3.000");
    expect(
      reportMapLine([
        [-179, 3],
        [179, 1],
      ]),
    ).toBe("M-179.000,-3.000L-180.000,-2.000M180.000,-2.000L179.000,-1.000");
    expect(
      reportMapLine([
        [180, 1],
        [-180, 3],
      ]),
    ).not.toContain("NaN");
  });
});
