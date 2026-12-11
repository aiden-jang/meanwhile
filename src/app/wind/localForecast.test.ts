import { expect, it } from "vitest";
import { localWindReading, sampleLocalWind, windPlot } from "./localForecast";
import type { WindGrid } from "../../geo/windGrid";

const grid: WindGrid = {
  columns: 2,
  rows: 2,
  west: 0,
  north: 6,
  dx: 180,
  dy: -6,
  east: Float32Array.of(0, 3, 0, 3),
  northward: Float32Array.of(0, 4, 0, 4),
};

it("samples each forecast at the view center and distinguishes calm wind from missing coverage", () => {
  const frames = [{ at: 1, windGrid: grid }, { at: 2 }];
  const [calm, missing] = sampleLocalWind(frames, 0, 3);
  expect(localWindReading(calm!.wind)).toEqual({ speed: "<0.5", direction: null, degrees: null });
  expect(localWindReading(missing!.wind)).toEqual({ speed: "—", direction: null, degrees: null });

  const moving = sampleLocalWind(frames, 90, 3)[0]!;
  const { speed, direction, degrees } = localWindReading(moving.wind);
  expect(speed).toBe("2.5");
  expect(direction).toBe("NE");
  expect(degrees).toBeCloseTo(36.87, 2);
  expect(windPlot(sampleLocalWind(frames, 90, 8), 360)).toBeNull();
});

it("positions samples by valid time and breaks the trace across a missing forecast", () => {
  const wind = { east: 0, north: 5, speed: 5 };
  const samples = [
    { at: 0, wind },
    { at: 3, wind },
    { at: 6, wind: null },
    { at: 12, wind },
  ];
  const plot = windPlot(samples, 360)!;
  const [start, first, gap, end] = plot.dots;
  expect(first!.x - start!.x).toBeCloseTo((end!.x - start!.x) / 4);
  expect(gap!.y).toBeNull();
  expect(plot.path.match(/[ML]/g)).toEqual(["M", "L", "M"]);
});
