import { expect, it } from "vitest";
import { createStore } from "../../data/store";
import type { Reading } from "../../data/types";
import { day, daylightChange, nearby, replayStops, replayWindow } from "./replayWindow";
import { recommendations } from "./recommendations";
import { readDownloads, savedReading, storyReading } from "./offlineReadings";
import { skyCities } from "../tonight/cities";

const end = Date.UTC(2026, 11, 21, 18);
const live = { kind: "live", since: end - 3 * day } as const;
const coverage = {
  archive: null,
  statuses: { usgs: live, emsc: live },
  covered: { usgs: end - 2 * day, emsc: end - day },
  seedFailed: {},
};
function quake(id: string, time: number, extra: Partial<Reading> = {}): Reading {
  return {
    source: "usgs",
    time,
    id,
    magnitude: 4,
    scale: "mb",
    lat: 40.7,
    lon: -74,
    place: "New York",
    kind: "earthquake",
    receivedAt: end,
    depthKm: 10,
    ...extra,
  };
}
it("separates origin windows and agency scales without counting a second account in the comparison", () => {
  const store = createStore(20);
  store.ingest(quake("old", end - 2 * day));
  store.ingest(quake("yesterday", end - day));
  store.ingest(quake("new", end));
  store.ingest(quake("other", end - 200, { source: "emsc", scale: "ml", magnitude: 4.2 }));
  store.ingest(quake("future", end + 600000));
  store.ingest(quake("low", end - 800000, { magnitude: 3.4 }));
  store.ingest(quake("blast", end - 1800000, { kind: "explosion" }));
  const window = replayWindow(store, coverage, end);
  expect(window.events.map((r) => r.scale)).toEqual(["ml", "mb"]);
  expect(window.comparison).toEqual({ agency: "usgs", today: 1, previous: 1 });
  expect(window.partial).toBe(false);
  expect(nearby(store, skyCities[0], end - 500, end)).toHaveLength(1);
  expect(
    nearby(
      store,
      skyCities.find((c) => c.name === "Tokyo")!,
      end - day,
      end,
    ),
  ).toHaveLength(0);
});
it("spaces autoplay stops while retaining simultaneous agency reports for manual steps", () => {
  const store = createStore(10);
  store.ingest(quake("first", end - day / 4));
  store.ingest(quake("second", end - day / 4, { source: "emsc" }));
  store.ingest(quake("third", end - day / 8));
  const { events } = replayWindow(store, coverage, end);
  expect(replayStops(events).map((r) => r.time)).toEqual([end - day / 4, end - day / 8]);
  expect(events).toHaveLength(3);
});
it("does not compare a partial seed, disconnected agency, full ring or archive with a live day", () => {
  const store = createStore(1);
  expect(replayWindow(store, coverage, end).comparison?.today).toBe(0);
  expect(replayWindow(store, { ...coverage, seedFailed: { usgs: true } }, end).comparison).toBeNull();
  expect(
    replayWindow(store, { ...coverage, covered: { usgs: null, emsc: end - day } }, end).comparison,
  ).toBeNull();
  expect(
    replayWindow(store, { ...coverage, statuses: { emsc: live, usgs: { kind: "idle" } } }, end).comparison,
  ).toBeNull();
  expect(replayWindow(store, { ...coverage, archive: { from: end - day, to: end } }, end)).toMatchObject({
    comparison: null,
    events: [],
  });
  store.ingest(quake("one", end));
  expect(replayWindow(store, coverage, end).comparison).toBeNull();
});
it("handles different civil dates and polar nights without synthetic crossings", () => {
  expect(daylightChange(skyCities[0], end).event).toBe("Sunset");
  expect(
    daylightChange(
      skyCities.find((c) => c.name === "Seoul")!,
      end,
    ).event,
  ).toBe("Sunrise");
  expect(
    daylightChange(
      skyCities.find((c) => c.name === "Tromsø")!,
      end,
    ).at,
  ).toBeNull();
});
it("keeps daily and weekly picks stable, promotes meteor dates and uses local history", () => {
  const today = recommendations(end, 0, []);
  expect(today[0].detail).toContain("Ursids");
  expect(today).toEqual(recommendations(end + 1000, 0, []));
  expect(recommendations(end, 1, [])).toEqual(recommendations(end + day, 1, []));
  const personal = recommendations(end, 2, ["moonfall"]);
  expect(personal[0].story.scene).toBe("night");
  expect(personal[0].story.id).not.toBe("moonfall");
  expect(new Set(personal.map((p) => p.story.id)).size).toBe(4);
});
it("keeps a dated reading independent of its bookmark and excludes personal notes", () => {
  const item = savedReading("test", { snapshot: { kind: "solar", at: end }, index: 2 });
  expect(item.title).toBe("Tokyo");
  expect(item.source).toContain("18:00 UTC");
  expect(readDownloads(JSON.stringify([null, { body: 3 }, item]))).toEqual([item]);
  expect(readDownloads("broken")).toEqual([]);
  expect(
    readDownloads(
      JSON.stringify([
        item,
        { ...item, title: "Duplicate" },
        { ...item, id: "" },
        { ...item, id: "two", title: " " },
        { ...item, id: "three", body: "x".repeat(8001) },
      ]),
    ),
  ).toEqual([item]);
  expect(
    readDownloads(JSON.stringify(Array.from({ length: 81 }, (_, i) => ({ ...item, id: String(i) })))),
  ).toHaveLength(80);
  const profile = storyReading({
    id: "float",
    position: {},
    seen: end,
    note: "private",
    observation: { at: end - day, depth: 12, temperature: 7, salinity: 34, note: "private" },
  });
  expect(profile.source).toContain("20 Dec 2026");
  expect(profile.body).toContain("7.00");
  expect(JSON.stringify(profile)).not.toContain("private");
});
