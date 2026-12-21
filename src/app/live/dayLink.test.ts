import { expect, it } from "vitest";
import { dayUrl, readDayLink } from "./dayLink";
import { earthToday } from "./edition";
import { snapshotMoment } from "./moment";
import { encodeFragment, type Snapshot } from "./snapshot";
import { distanceKm } from "../../geo/sphere";

const now = Date.UTC(2026, 11, 20, 18);
const origin = "https://example.org";
const quake: Snapshot = {
  kind: "quake",
  source: "usgs",
  id: "us7000u7ea",
  place: "northern Mid-Atlantic Ridge",
  at: Date.parse("2026-12-20T08:56:45.246Z"),
  scale: "mww",
  magnitude: 5.4,
  lon: -27.619,
  lat: 45.951,
  depthKm: 10,
};
const aurora: Snapshot = { kind: "aurora", probability: 57, at: now, lon: -5, lat: 63 };
const storm: Snapshot = {
  kind: "storm",
  name: "Hélène",
  id: "1",
  at: now - 1000,
  lon: -55,
  lat: 22,
  peakKmh: 120,
  source: "Test",
};
function recap(...items: Snapshot[]) {
  return earthToday(
    now,
    items.map((s) => snapshotMoment(s)),
  );
}

it("uses two distinct reports when their pins and sunset fit together", () => {
  const daily = recap(aurora, quake);
  expect(daily.stories.map((s) => s.row)).toEqual([
    "M5.4 in the North Atlantic",
    "Aurora forecast",
    "Sunset in Buenos Aires",
  ]);
  expect(daily.stories[1].source).toContain("Forecast");
  for (const s of daily.stories)
    expect(distanceKm(daily.overview.lon, daily.overview.lat, s.lon, s.lat)).toBeLessThan(7100);
  expect(recap(quake, storm).stories.map((s) => s.input.kind)).toContain("storm");
  expect(recap(quake, { ...aurora, at: now + 3600000 }).stories.map((s) => s.input.kind)).toContain("aurora");
});
it("uses solar events for weak, overlapping, distant or out-of-day alternatives", () => {
  for (const other of [
    { ...aurora, probability: 49 },
    { ...aurora, at: now + 7200001 },
    { ...storm, at: now + 1 },
    { ...storm, at: now - 86400000 },
    { ...storm, lon: 152, lat: -46 },
    { ...storm, lon: quake.lon, lat: quake.lat },
    quake,
  ]) {
    expect(recap(quake, other)).toEqual(recap(quake));
  }
  const midnight = Date.UTC(2026, 11, 21);
  expect(earthToday(midnight - 1000, [snapshotMoment({ ...aurora, at: midnight })])).toEqual(
    earthToday(midnight - 1000, []),
  );
});
it("round trips selected stories, source values and order after the day and feeds change", () => {
  for (const edition of [
    recap(),
    recap(aurora),
    recap(quake, aurora),
    recap(aurora, storm),
    recap({ ...quake, place: "São Paulo", depthKm: NaN }, storm),
  ]) {
    const url = new URL(dayUrl(edition, origin));
    expect(url.pathname).toBe("/share/day/2026-12-20/");
    expect(url.search).toBe("");
    const restored = readDayLink(url, now + 90 * 86400000);
    expect(restored).toEqual(edition);
    expect(dayUrl(restored!, origin)).toBe(url.href);
  }
});
it("rejects incomplete links, mismatched dates and untrusted story inputs", () => {
  const url = new URL(dayUrl(recap(quake, aurora), origin));
  const sunset = { kind: "sunset", city: "Buenos Aires" };
  expect(readDayLink(url, now - 3600000)).toBeNull();
  expect(readDayLink({ pathname: "/share/day/2026-12-21/", hash: url.hash }, now)).toBeNull();
  for (const hash of ["", "#v1=abc", "#v1=" + "a".repeat(2049), "#v2=abcd"])
    expect(readDayLink({ pathname: url.pathname, hash }, now)).toBeNull();
  for (const raw of [
    [now, quake, aurora],
    [now, quake, quake, sunset],
    [now, quake, storm, aurora],
    [now, quake, aurora, { kind: "sunset", city: "Tromsø" }],
    [now, quake, aurora, { ...sunset, body: "untrusted" }],
    [now, quake, aurora, { ...sunset, city: "unknown" }],
    [now, quake, { ...aurora, probability: 200 }, sunset],
    [now, quake, { ...aurora, at: now - 86400000 }, sunset],
    [now, { ...quake, place: "<b>fake</b>" }, aurora, sunset],
    [now, { ...quake, at: now + 1 }, aurora, sunset],
    [now, quake, null, sunset],
  ]) {
    url.hash = encodeFragment(raw);
    expect(readDayLink(url, now)).toBeNull();
  }
});
