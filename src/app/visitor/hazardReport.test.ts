import { describe, expect, it, vi } from "vitest";
import type { Reading } from "../../data/types";
import { parseWildfires } from "../../sources/wildfires";
import { parseFloods } from "../../sources/floods";
import { readHazardReports } from "../hazardReportCache";
import {
  readHazardReport,
  reportForMark,
  reportForQuake,
  reportTime,
  sameHazardReport,
} from "./hazardReport";

const at = Date.UTC(2026, 7, 21, 2, 3, 4);
const position = { lon: 107, lat: 3 };
const primary: Reading = {
  ...position,
  source: "usgs",
  id: "us123",
  magnitude: 4.2,
  scale: "ml",
  depthKm: 14.2,
  time: at,
  place: "SUMATRA",
  kind: "earthquake",
  receivedAt: at + 120_000,
};
const quake = { key: "q1", readings: [primary], primary };
const event = { ...position, id: "42", source: null, endedAt: at, startedAt: at - 86_400_000 };

describe("report snapshots", () => {
  it("preserves both accounts, including scale, agency, place and origin time independently of arrival order", () => {
    const other: Reading = {
      ...primary,
      source: "emsc",
      id: "123",
      place: "Indonesia",
      time: at + 1000,
      scale: "mb",
      magnitude: 4.4,
    };
    const report = reportForQuake({ ...quake, readings: [other, primary] });
    expect(report.title).toBe("Sumatra");
    expect(report.source).toBe("USGS + EMSC");
    expect(reportTime(report)).toContain("02:03:04 UTC");
    expect(report.value).toBe("USGS ml 4.2");
    expect(report.detail).toContain("EMSC mb 4.4");
    expect(report.detail).toContain("02:03:05 UTC");
    expect(report.detail).toContain("Indonesia");
    const later = reportForQuake({ key: "q58", primary, readings: [primary, other] });
    expect(sameHazardReport(report, later)).toBe(true);
    expect(sameHazardReport(report, reportForQuake(quake))).toBe(false);
  });

  it("keeps the selected cyclone reading even if its track and advisory change", () => {
    const storm = { ...event, name: "TEST", source: "JTWC", peakKmh: 100, track: [] };
    const fix = { lon: 118, lat: 5, at: at - 3600000, windKmh: 72, pressureHpa: 998 };
    const report = reportForMark({ kind: "cyclone", subject: storm }, false, fix);
    expect(report).toMatchObject({
      source: "JTWC via GDACS",
      value: "Wind 72 km/h · 998 hPa",
      detail: "Peak wind 100 km/h",
      at: fix.at,
      lon: 118,
      lat: 5,
    });
    const undated = reportForMark({ kind: "cyclone", subject: storm }, false, { ...fix, at: null });
    expect(reportTime(undated)).toBe("Report time unavailable");
    expect(undated.key).not.toEqual(report.key);
  });

  it("keeps GDACS names and places for fire and flood searches without fabricating severity", () => {
    const data = {
      features: [
        {
          geometry: { coordinates: [107, 3] },
          properties: {
            eventid: 42,
            country: "Indonesia",
            eventname: "  North Sumatra  ",
            iscurrent: "true",
            fromdate: "2026-08-20T02:03:04",
            todate: "2026-08-21T02:03:04",
            severitydata: { severity: 0 },
          },
        },
      ],
    };
    const fire = reportForMark({ kind: "fire", subject: parseWildfires(data)[0]! });
    const flood = reportForMark({ kind: "flood", subject: parseFloods(data)[0]! });
    expect(fire.title).toBe("North Sumatra");
    expect(flood.title).toBe("North Sumatra");
    expect(fire.detail).toContain("Indonesia");
    expect(fire.value).toBe("0 ha burned");
    expect(flood.value).toContain("Aug 2026");
    expect(flood.key).not.toBe(fire.key);
    expect(reportTime(fire)).toContain("Latest detection");
  });

  it("keeps historical records distinct from current reports and labels episode dates", () => {
    const volcano = { kind: "volcano" as const, subject: { ...event, name: "Etna", country: "Italy" } };
    const live = reportForMark(volcano);
    const past = reportForMark(volcano, true);
    expect(reportTime(live)).toContain("Episode recorded");
    expect(reportTime(past)).toContain("Record closed");
    expect(past.source).toBe("NASA EONET");
    expect(live.key).not.toBe(past.key);
    expect(live.detail).toBe("Current status unknown");
  });

  it("reads only validated fields from the device", () => {
    const report = reportForQuake(quake);
    expect(readHazardReport({ ...report, extra: "discard" })).toEqual(report);
    for (const bad of [
      { at: NaN },
      { at: 1e16 },
      { lat: 91 },
      { lon: null },
      { kind: "__proto__" },
      { key: "quake:\ud800" },
      { source: "" },
      { detail: {} },
    ]) {
      expect(readHazardReport({ ...report, ...bad })).toBeNull();
    }
  });

  it("reads legacy cached places and rejects malformed names or out-of-range dates", () => {
    const item = { ...event, country: "Indonesia" };
    let reports = [item];
    vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({ at: Date.now(), reports }) });
    try {
      expect(readHazardReports("floods")?.reports).toEqual(reports);
      reports = [{ ...item, ...{ eventName: 42 } }];
      expect(readHazardReports("floods")).toBeUndefined();
      reports = [{ ...item, startedAt: 1e16 }];
      expect(readHazardReports("floods")).toBeUndefined();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
