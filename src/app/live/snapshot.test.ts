import { expect, it } from "vitest";
import { liveUrl, readLiveLink, type Snapshot } from "./snapshot";
import { auroraHighlight, featuredMoment, stormHighlight } from "./highlights";
import { snapshotMoment } from "./moment";

const at = Date.UTC(2026, 11, 20, 8);
const quake: Snapshot = {
  kind: "quake",
  at,
  source: "emsc",
  id: "123",
  place: "南島, New Zealand",
  lat: -44,
  lon: 172,
  magnitude: 5.4,
  scale: "mb",
  depthKm: NaN,
};
const forecast: Snapshot = { kind: "aurora", at, lon: 30, lat: 68, probability: 62 };
const storm = { id: "456", at, name: "Hélène", source: null, lon: -65, lat: 25, peakKmh: 140 };
const origin = "https://example.org";

function link(snapshot: Snapshot, index = 0) {
  return new URL(liveUrl({ snapshot, index }, origin));
}

it("replays all three stops with the original values even after the feeds roll over", () => {
  const readings: Snapshot[] = [quake, forecast, { kind: "storm", ...storm }, { kind: "solar", at }];
  for (const snapshot of readings) {
    for (const index of [0, 1, 2]) {
      const url = link(snapshot, index);
      expect(url.pathname).toBe(`/share/live/${snapshot.kind}/${at}/${index}/`);
      const restored = readLiveLink(url, at + 7 * 86400000);
      expect(restored).toEqual({ snapshot, index });
      const replay = snapshotMoment(restored!.snapshot);
      expect(replay.stops).toEqual(snapshotMoment(snapshot).stops);
      expect(replay.stops[0].report).toBeUndefined();
    }
  }
});
it("rejects invalid links, untrusted fields, impossible readings and out-of-range times", () => {
  const urls = [
    link(quake, 3),
    link({ ...quake, lon: 185 }),
    link({ ...quake, place: "<b>quake</b>" }),
    link({ ...quake, place: "x".repeat(200000) }),
    link({ ...quake, magnitude: Infinity }),
    link({ ...forecast, probability: 101 }),
    link({ ...forecast, at: at + 3 * 3600000 }),
    link({ ...quake, at: at + 3600000 }),
    link(Object.assign({}, quake, { report: "fake" })),
    ...["", "#v2=e30", "#v1=----", "#v1=" + "a".repeat(2050)].map((hash) => ({
      pathname: link(quake).pathname,
      hash,
    })),
  ];
  for (const url of urls) expect(readLiveLink(url, at)).toBeNull();
  expect(readLiveLink(link({ ...forecast, at: at + 3600000 }), at)).not.toBeNull();
});
it("uses a dated night-side forecast and preserves the modeled probability", () => {
  const point = { lon: 330, lat: 65, probability: 30 };
  expect(auroraHighlight(undefined, point)).toBeNull();
  expect(auroraHighlight(at, undefined)).toBeNull();
  const sky = auroraHighlight(at, point)!;
  expect(sky).toMatchObject({ lon: -30, lat: 65, at });
  expect(snapshotMoment(sky).stops[0]).toMatchObject({ tag: "30%", source: "NOAA · OVATION · Forecast" });
});
it("only features the newest current storm and separates lifetime peak winds from report time", () => {
  const active = { ...storm, track: [], startedAt: at - 86400000, endedAt: at };
  const ineligible = [
    { ...active, ended: true as const },
    { ...active, recordedOnly: true as const },
    { ...active, endedAt: at + 1 },
    { ...active, endedAt: at - 86400001 },
    { ...active, endedAt: null },
  ];
  expect(stormHighlight(ineligible, at)).toBeNull();
  const latest = stormHighlight([...ineligible, active, { ...active, id: "earlier", endedAt: at - 1 }], at);
  expect(latest).toEqual({ kind: "storm", ...storm });
  expect(snapshotMoment(latest!).stops[0].description).toContain("over the life of the storm");
});
it("rotates eligible leads hourly while keeping lower-probability forecasts optional", () => {
  const q = snapshotMoment(quake),
    sky = snapshotMoment(forecast),
    low = snapshotMoment({ ...forecast, probability: 30 });
  const fallback = snapshotMoment({ kind: "solar", at });
  expect(featuredMoment([q, sky], at)).toBe(q);
  expect(featuredMoment([q, sky], at + 3600000)).toBe(sky);
  expect(featuredMoment([q, low], at + 3600000)).toBe(q);
  expect(featuredMoment([fallback, low], at)).toBe(fallback);
  expect(featuredMoment([], at)).toBeNull();
});
