import { expect, it } from "vitest";
import type { HazardReport } from "./hazardReport";
import { keepReport, readSavedReports } from "./savedReports";

const report: HazardReport = {
  key: "fire:gdacs:100",
  kind: "fire",
  source: "GDACS",
  title: "California",
  at: 1_750_000_000_000,
  lon: -121,
  lat: 36,
  value: "200 ha burned",
  detail: "",
};
const revised = { ...report, value: "250 ha burned" };
const other = { ...report, key: "fire:gdacs:200" };

it("reads valid snapshots once in saved order even with damaged entries", () => {
  expect(readSavedReports("{")).toEqual([]);
  const saved = [null, { ...report, lat: 100 }, revised, other, report];
  expect(readSavedReports(JSON.stringify(saved))).toEqual([revised, other]);
});

it("updates a report in place of its earlier snapshot and keeps newer data on undo", () => {
  expect(keepReport([other, report], revised)).toEqual([revised, other]);
  expect(keepReport([other], report, 1)).toEqual([other, report]);
  expect(keepReport([other, revised], report, 0)).toEqual([other, revised]);
});

it("allows updates at capacity without silently evicting a saved report", () => {
  const full = Array.from({ length: 64 }, (_, index) => ({ ...report, key: `fire:gdacs:${index}` }));
  expect(keepReport(full, other)).toBeNull();
  const updated = keepReport(full, { ...revised, key: full[1]!.key });
  expect(updated).toHaveLength(full.length);
  expect(readSavedReports(JSON.stringify(updated))).toEqual(updated);
});
