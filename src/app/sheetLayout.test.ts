import { describe, expect, it } from "vitest";
import { nearestStop, sheetSizes, sheetStops } from "./sheetLayout";

describe("phone sheet space", () => {
  it("keeps the existing stops when no footer space is reserved", () => {
    expect(sheetStops(844)).toEqual([180, 363, 692]);
  });

  it("reserves the credit without squeezing controls below the viewport", () => {
    expect(sheetStops(844, 60)).toEqual([150, 303, 632]);
    expect(sheetStops(375, 60)).toEqual([150, 210, 248]);
    expect(sheetStops(375, 94)).toEqual([150, 176, 214]);
  });

  it("keeps ordered snap positions across portrait, landscape and safe areas", () => {
    for (const height of [240, 320, 375, 640, 844, 900]) {
      for (const footer of [60, 94]) {
        const [first, half, last] = sheetStops(height, footer);
        expect(first).toBeGreaterThan(0);
        expect(half).toBeGreaterThanOrEqual(first);
        expect(last).toBeGreaterThanOrEqual(half);
        expect(last + footer).toBeLessThanOrEqual(height * 0.82 + 1);
      }
    }
  });

  it("keeps the globe visible in the split view and reserves the header when fully expanded", () => {
    const { full, expanded, balanced, compact } = sheetSizes(844, 60, 60);
    expect([full, expanded, balanced, compact]).toEqual([82, 150, 459, 632]);
    expect(sheetSizes(844, 60, 60).reports).toBe(303);
    expect(sheetSizes(568, 60, 60).balanced).toBe(220);
    expect(sheetSizes(844, 94, 103.5).full).toBe(126);
    expect(sheetSizes(375, 60, 60).compact).toBe(248);
  });

  it("leaves at least 320px for stories in the taller split view, including safe areas", () => {
    for (const height of [600, 640, 768, 844, 900]) {
      for (const footer of [60, 94]) {
        const { balanced } = sheetSizes(height, footer, 60);
        expect(height - footer - balanced).toBeGreaterThanOrEqual(320);
      }
    }
  });

  it("reveals more globe during a location preview without collapsing the controls", () => {
    for (const height of [568, 600, 640, 844, 900, 950]) {
      for (const footer of [60, 94]) {
        const { balanced, preview, compact } = sheetSizes(height, footer, 60);
        expect(preview).toBeGreaterThan(balanced);
        expect(preview).toBeLessThanOrEqual(compact - 56);
      }
    }
  });

  it("snaps to full height only after pulling past the midpoint above expanded", () => {
    const { full, expanded, balanced, compact } = sheetSizes(568, 60, 60);
    const stops = [full, expanded, balanced, compact];
    expect(nearestStop(100, stops)).toBe(full);
    expect(nearestStop(116, stops)).toBe(expanded);
    expect(nearestStop(160, stops)).toBe(expanded);
    expect(nearestStop(240, stops)).toBe(balanced);
    expect(nearestStop(385, stops)).toBe(compact);
  });
});
