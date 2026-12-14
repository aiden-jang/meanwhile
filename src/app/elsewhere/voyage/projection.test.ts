import { describe, expect, it } from "vitest";
import { center, radius, route, remaining, equinox, clocks } from "./projection";

describe("Great-circle flight", () => {
  it("pins the city centers to the polar illustration and exaggerates only the aircraft altitude", () => {
    expect(route(0)[0]).toBeCloseTo(1006.07, 2);
    expect(route(0)[1]).toBeCloseTo(533.5, 2);
    expect(route(1)[0]).toBeCloseTo(195.35, 2);
    expect(route(1)[1]).toBeCloseTo(645.76, 2);
    for (const p of [0, 1]) expect(route(p)).toEqual(route(p, false));
    expect(route(0.5, false)[1] - route(0.5)[1]).toBeCloseTo(132);
    expect(route(NaN)).toEqual(route(0));
    expect(route(2)).toEqual(route(1));
  });
  it("advances along equal central angles without cutting through the globe", () => {
    expect(remaining(0)).toBe(10850);
    expect(remaining(0.5)).toBe(5425);
    expect(remaining(1)).toBe(0);
    function surface(p: number) {
      const [x, y] = route(p, false).map((value) => (value - center) / radius);
      return [x, y, Math.sqrt(1 - x * x - y * y)];
    }
    for (let i = 0; i < 24; i++) {
      const a = surface(i / 24),
        b = surface((i + 1) / 24);
      const arc = Math.acos(a.reduce((sum, value, j) => sum + value * b[j], 0));
      expect(arc * 6371).toBeCloseTo(10850 / 24, 1);
    }
  });
});

describe("March equinox simulation", () => {
  it("maintains March equinox civil offsets as UTC crosses midnight", () => {
    expect(clocks(0)).toEqual({ utc: "00:00", newYork: "20:00", london: "00:00" });
    expect(clocks(1 / 6)).toEqual({ utc: "04:00", newYork: "00:00", london: "04:00" });
    expect(clocks(0.5)).toEqual({ utc: "12:00", newYork: "08:00", london: "12:00" });
    expect(clocks(1)).toEqual({ utc: "24:00", newYork: "20:00", london: "00:00" });
  });
  it("keeps the visible terminator on the sphere, with its ends on the limb and its midpoint cycling daily", () => {
    for (let hour = 0; hour < 24; hour++) {
      const { boundary } = equinox(hour / 24);
      for (let i = 0; i <= 20; i++) {
        const [x, y] = boundary(i / 20);
        const r = Math.hypot(x - center, y - center);
        expect(r).toBeLessThanOrEqual(radius + 1e-6);
        if (i === 0 || i === 20) expect(r).toBeCloseTo(radius);
      }
    }
    const midnight = equinox(0).boundary(0.5);
    const end = equinox(1).boundary(0.5);
    expect(end[0]).toBeCloseTo(midnight[0]);
    expect(end[1]).toBeCloseTo(midnight[1]);
  });
  it("crosses the plate center at local solar dawn and dusk, with opposite directions of light", () => {
    const dawn = equinox((90 + 47) / 360),
      dusk = equinox((270 + 47) / 360);
    for (const moment of [dawn, dusk]) {
      const [x, y] = moment.boundary(0.5);
      expect(x).toBeCloseTo(center);
      expect(y).toBeCloseTo(center);
    }
    expect(Math.cos(dawn.tilt)).toBeCloseTo(1);
    expect(Math.cos(dusk.tilt)).toBeCloseTo(-1);
  });
});
