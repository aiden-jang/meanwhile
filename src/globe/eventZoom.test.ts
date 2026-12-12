import { describe, expect, it, vi } from "vitest";
import { createStore } from "../data/store";
import type { Filters } from "../data/types";
import { CLUSTER_UNTIL } from "./cluster";
import { createEventZoom } from "./eventZoom";
import { createEventLayer } from "./events";

function fixture() {
  const now = 1_700_000_000_000;
  const store = createStore(2);
  for (let i = 0; i < 2; i++) {
    store.ingest({
      id: String(i),
      source: "usgs",
      time: now - i * 100,
      receivedAt: now,
      lat: 12,
      lon: 100,
      place: "test",
      magnitude: 4 + i,
      depthKm: 20,
      kind: "earthquake",
      scale: "ml",
    });
  }
  const filters: Filters = { minMagnitude: 0, windowMs: 100, sources: new Set(["usgs"]) };
  const layer = createEventLayer(2);
  const globe = { setMarkZoom: vi.fn(), beginRegroup: vi.fn() };
  const sync = vi.fn((zoom: number, at: number) => layer.sync(store, filters, at, zoom));
  const events = createEventZoom(globe, sync);
  return { events, globe, sync, now, layer, filters, store };
}

describe("event geometry during zoom", () => {
  it("leaves the individual earthquake buffers untouched while other hazard glyphs resize", () => {
    const { events, now, globe, sync, layer } = fixture();
    events.refresh(3, now);
    for (let frame = 1; frame <= 60; frame++) events.move(3 + frame / 20, now, false);
    expect(sync).toHaveBeenCalledTimes(1);
    expect(globe.setMarkZoom).toHaveBeenLastCalledWith(6);
    expect(globe.beginRegroup).not.toHaveBeenCalled();
    expect(layer.object.geometry.drawRange.count).toBe(2);
    layer.dispose();
  });

  it("rebuilds for clustered zooms and even a subpixel crossing in either direction", () => {
    const { events, now, globe, layer, sync } = fixture();
    events.refresh(1, now);
    const count = () => layer.object.geometry.drawRange.count;
    events.move(CLUSTER_UNTIL - 0.0001, now, true);
    expect(sync).toHaveBeenCalledTimes(2);
    expect(count()).toBe(1);
    events.move(CLUSTER_UNTIL, now, true);
    expect(count()).toBe(2);
    expect(globe.beginRegroup).toHaveBeenLastCalledWith(true);
    events.move(CLUSTER_UNTIL - 0.0001, now, false);
    expect(count()).toBe(1);
    expect(globe.beginRegroup).toHaveBeenLastCalledWith(false);
    layer.dispose();
  });

  it("applies new filters, time windows and fresh data even at close zoom", () => {
    const { events, now, layer, filters, store } = fixture();
    const count = () => layer.object.geometry.drawRange.count;
    events.refresh(3, now);
    events.move(4, now + 1, false);
    expect(count()).toBe(1);
    filters.minMagnitude = 5;
    events.refresh(4, now + 1);
    expect(count()).toBe(0);
    events.refresh(4, now);
    expect(count()).toBe(1);
    store.clear();
    events.refresh(4, now);
    expect(count()).toBe(0);
    layer.dispose();
  });
});
