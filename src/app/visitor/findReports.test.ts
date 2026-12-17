import { describe, expect, it } from "vitest";
import { createStore } from "../../data/store";
import { findReports } from "./findReports";
import { reportForMark } from "./hazardReport";
import type { HazardReportData } from "./HazardReports";

const fire = {
  id: "fire-1",
  eventName: "Sierra de la Culebra",
  country: "Spain",
  source: "EFFIS",
  lon: -6.4,
  lat: 41.9,
  hectares: 320,
  startedAt: null,
  endedAt: Date.UTC(2026, 7, 12),
};
const data: HazardReportData = {
  archived: false,
  revision: 0,
  quakes: createStore(1),
  fires: [fire],
  cyclones: [],
  floods: [],
  volcanoes: [],
};
const snapshot = reportForMark({ kind: "fire", subject: fire });

describe("hazard reports in Find", () => {
  it("deduplicates matching saved readings but preserves the earlier value after an update", () => {
    const query = "EFFIS Spain Wildfires Culebra";
    expect(findReports(query, data, [snapshot])).toMatchObject([
      { current: true, saved: true, report: snapshot },
    ]);
    const changed = { ...data, fires: [{ ...fire, hectares: 400 }] };
    const results = findReports(query, changed, [snapshot]);
    expect(results).toMatchObject([
      { current: true, saved: false, report: { value: "400 ha burned" } },
      { current: false, saved: true, report: snapshot },
    ]);
    expect(results[0]?.key).not.toBe(results[1]?.key);
  });

  it("keeps saved reports searchable without a live feed and excludes live data in an archive", () => {
    expect(findReports("   ", data, [snapshot])).toEqual([]);
    expect(findReports("wildfire", { ...data, archived: true }, [])).toEqual([]);
    expect(findReports("spain", { ...data, fires: [] }, [snapshot])).toMatchObject([
      { current: false, saved: true, report: snapshot },
    ]);
  });

  it("finds the alternate agency's place and keeps the newest matching quakes", () => {
    const quakes = createStore(30);
    for (let index = 0; index < 15; index++) {
      const time = Date.UTC(2026, 7, 12, index);
      const reading = {
        kind: "earthquake",
        id: String(index),
        magnitude: 4.2,
        scale: "mb",
        lat: 40,
        lon: -28,
        depthKm: 10,
        time,
        receivedAt: time,
      };
      quakes.ingest({ ...reading, source: "usgs", place: "North Atlantic" });
      if (!index) {
        const lookup = (q: string) => findReports(q, { ...data, quakes }, []);
        expect(lookup("earthquake atlantic")).toHaveLength(1);
        expect(lookup("acores usgs")).toEqual([]);
        quakes.ingest({ ...reading, source: "emsc", place: "Faial" });
        expect(lookup("earthquake faial atlantic usgs")).toHaveLength(1);
        quakes.ingest({ ...reading, source: "emsc", place: "Açores" });
        expect(lookup("faial")).toEqual([]);
      } else quakes.ingest({ ...reading, source: "emsc", place: "Açores" });
    }
    const matches = findReports("acores usgs", { ...data, quakes }, []);
    expect(matches).toHaveLength(12);
    expect(matches[0]?.report.at).toBe(Date.UTC(2026, 7, 12, 14));
    expect(matches.at(-1)?.report.at).toBe(Date.UTC(2026, 7, 12, 3));
  });
});
