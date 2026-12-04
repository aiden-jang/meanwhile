import { afterEach, expect, it, vi } from "vitest";
import { swell } from "./swell";
import type { ObservationData } from "../../app/observations/types";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("makes the forecast usable before the buoy reports and keeps its station and times when it does", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const hour = Date.parse("2026-12-04T12:00:00Z");
  vi.setSystemTime(hour);
  let finishReport!: (response: Response) => void;
  const report = new Promise<Response>((resolve) => {
    finishReport = resolve;
  });
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.includes("erddap")) return report;
    const params = new URL(url).searchParams;
    const lons = params.get("longitude")!.split(",").map(Number);
    return Response.json(
      params
        .get("latitude")!
        .split(",")
        .map((lat, i) => ({
          latitude: Number(lat),
          longitude: lons[i],
          hourly: {
            time: [hour / 1000, hour / 1000 + 10800],
            swell_wave_height: [1.8, 2.1],
            swell_wave_direction: [302, 312],
            wave_height: [2.2, 2.5],
            wave_period: [12, 14],
          },
        })),
    );
  });
  let first!: (data: ObservationData) => void;
  const published = new Promise<ObservationData>((resolve) => {
    first = resolve;
  });
  const loaded = swell.load("156", new AbortController().signal, undefined, first);
  const forecast = await published;
  expect(forecast.frames[0]!.swellStation).toMatchObject({
    id: "156",
    name: "Monterey Canyon",
    steps: [
      { height: 2.2, direction: 302 },
      { height: 2.5, direction: 312 },
    ],
  });
  expect(forecast.frames[0]!.measurements).toContainEqual({ label: "CDIP buoy report", value: "Checking…" });
  finishReport(
    Response.json({ table: { rows: [["2026-12-04T12:08:00Z", 36.7592, -121.9503, 2.28, 15.5]] } }),
  );
  const completed = await loaded;
  expect(completed.target).toEqual(forecast.target);
  expect(completed.frames[1]!.swellStation).toEqual(forecast.frames[1]!.swellStation);
  expect(completed.frames[1]!.at).toBe(forecast.frames[1]!.at);
  expect(completed.frames[1]!.measurements).toContainEqual({
    label: "Latest measured wave height",
    value: "2.3 m",
  });
  expect(completed.frames[1]!.details?.rows).toContainEqual({
    label: "Nearby model height at that hour",
    value: "2.2 m",
  });
});
