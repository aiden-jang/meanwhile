import { expect, test } from "vitest";
import { fireSamples, heatColour } from "./fireSamples";

test("thermal picks retain measured coordinates and power and leave dense neighbors individually plotted", () => {
  const rows = [
    [1000, -121, 40, 7],
    [1000, -121.001, 40, 20],
    [1000, -120.55, 40, 55],
    [1000, -120.45, 40.55, 12],
    [1000, -120.8, 40.85, 2],
  ];
  const picks = fireSamples(rows);
  expect(picks.map(({ power }) => power)).toEqual([55, 20, 12]);
  expect(picks[1]).toEqual({ lon: -121.001, lat: 40, power: 20 });
  expect(fireSamples(rows.slice(0, 2))).toEqual([picks[1]]);
  expect(rows[0]![3]).toBe(7);
  expect([9.99, 10, 49.99, 50].map(heatColour)).toEqual([0xc87855, 0xffb971, 0xffb971, 0xffe4af]);
});
