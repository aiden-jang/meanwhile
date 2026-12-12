import { describe, expect, it } from "vitest";
import { createStore } from "../data/store";
import type { Filters, Reading } from "../data/types";
import type { FeedSnapshot } from "./feed";
import { landingQuake } from "./useDiscoveries";

const hour = 3_600_000;
const day = 24 * hour;
const now = Date.UTC(2026, 0, 10);

function feed() {
  const store = createStore(10);
  const snapshot: Pick<FeedSnapshot, "archive" | "statuses"> = {
    archive: null,
    statuses: { usgs: { kind: "live", since: now }, emsc: { kind: "live", since: now } },
  };
  const filters: Filters = { minMagnitude: 2, windowMs: 7 * day, sources: new Set(["usgs", "emsc"]) };
  function add(id: string, overrides: Partial<Reading> = {}) {
    return store.ingest({
      id,
      source: "usgs",
      magnitude: 4.5,
      scale: "Mww",
      lon: 141,
      lat: 38,
      depthKm: 27,
      time: now - hour,
      place: "HONSHU, JAPAN",
      kind: "earthquake",
      receivedAt: now,
      ...overrides,
    }).quake;
  }
  const pick = () => landingQuake({ store, snapshot, filters, now });
  return { add, pick, snapshot, filters };
}

describe("the landing earthquake report", () => {
  it("keeps the strongest event's store key and primary reading when both agencies report it", () => {
    const { add, pick } = feed();
    const event = add("first", { source: "emsc", magnitude: 5.9, scale: "mb" });
    add("primary", { magnitude: 5.7 });
    add("smaller", { magnitude: 5.5, time: now });
    expect(event.readings).toHaveLength(2);
    const report = pick();
    expect(report?.key).toBe(event.key);
    expect(report?.reading).toBe(event.primary);
    expect(report?.reading).toMatchObject({ id: "primary", scale: "Mww", magnitude: 5.7 });
  });

  it("breaks magnitude ties by origin time regardless of arrival order", () => {
    const { add, pick } = feed();
    add("earlier", { time: now - 2 * hour });
    const latest = add("latest", { time: now });
    add("late arrival", { time: now - hour });
    expect(pick()?.key).toBe(latest.key);
  });

  it("ignores non-earthquakes, future reports and events older than a day even in a longer window", () => {
    const { add, pick } = feed();
    expect(pick()).toBeNull();
    add("old", { time: now - day - 1 });
    add("future", { time: now + 1 });
    add("blast", { kind: "quarry blast" });
    expect(pick()).toBeNull();
    const edge = add("edge", { time: now - day });
    expect(pick()?.key).toBe(edge.key);
  });

  it("honors the selected source, narrower window and magnitude floor", () => {
    const { add, pick, filters } = feed();
    const visible = add("visible", { source: "emsc" });
    add("disabled", { magnitude: 6, time: now });
    filters.sources = new Set(["emsc"]);
    expect(pick()?.key).toBe(visible.key);
    filters.windowMs = hour - 1;
    expect(pick()).toBeNull();
    filters.windowMs = hour;
    filters.minMagnitude = 4.6;
    expect(pick()).toBeNull();
  });

  it("falls back to a live source and hides the shortcut if no source is live", () => {
    const { add, pick, snapshot } = feed();
    const other = add("other", { source: "emsc" });
    add("unavailable", { magnitude: 6, time: now });
    snapshot.statuses.usgs = { kind: "failing", reason: "offline", retryAt: now };
    expect(pick()?.key).toBe(other.key);
    snapshot.statuses.emsc = { kind: "idle" };
    expect(pick()).toBeNull();
  });
});
