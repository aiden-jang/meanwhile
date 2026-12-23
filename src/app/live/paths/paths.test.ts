import { cityNightOpening } from "../../tonight/nightfall";
import { expect, it } from "vitest";
import { skyCities } from "../../tonight/cities";
import { evening } from "../evening";
import { day } from "../replayWindow";
import { calendar, sightsTonight, reminders } from "./schedule";
import { coverage, featuredQuake, sources, weekStops } from "./history";
import { byName, pairPath, readPair, readWeek, weekPath, type Week } from "./links";
import type { Archive } from "../../../sources/archive";
import { isBrowserAnalyticsEvent } from "../../../../analytics/schema";
const end = Date.UTC(2026, 11, 22);
const origin = "https://example.org";
const quake = {
  id: "agency-report",
  time: end - day,
  kind: "earthquake",
  source: "usgs",
  magnitude: 5.7,
  scale: "mww",
  depthKm: 12,
  place: "Pacific",
  lon: -141,
  lat: 35,
  receivedAt: end,
} as const;
const archive: Archive = {
  from: end - 7 * day,
  to: end,
  readings: [quake, { ...quake, time: end, magnitude: 7 }, { ...quake, kind: "explosion", magnitude: 6 }],
  answered: { usgs: { count: 3, truncated: false }, emsc: null },
};
it("round-trips all public city names, rejecting aliases and repeated cities", () => {
  for (const { name } of skyCities) {
    const pair = { first: name, second: name === "Seoul" ? "Tokyo" : "Seoul", at: end };
    expect(readPair(pairPath(pair))).toEqual(pair);
  }
  expect(readPair("/share/pair/private/seoul/" + end + "/")).toBeNull();
  expect(readPair("/share/pair/seoul/seoul/" + end + "/")).toBeNull();
  expect(readPair("/share/pair/seoul/tokyo/" + (end + 1) + "/")).toBeNull();
});
it("keeps the same UTC reminder and local date through calendar import", () => {
  const at = Date.UTC(2026, 11, 21, 18);
  const night = evening(byName("New York"), at);
  const sights = sightsTonight(night, at);
  expect(sights.map((s) => s.body)).toContain("Ursids");
  expect(
    sights.every((s, i) => s.when < night.end && s.when > at && (!i || sights[i - 1].when <= s.when)),
  ).toBe(true);
  const first = sights[0];
  const ics = calendar(night, first, 10, at);
  const lines = ics.split("\r\n");
  expect(lines.every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
  expect(lines).toContain(
    "DTSTART:" + new Date(first.when).toISOString().replace(/[-:]/g, "").replace(".000Z", "Z"),
  );
  expect(lines).toContain("TRIGGER:-PT10M");
  expect(ics).toContain("END:VCALENDAR\r\n");
  expect(sightsTonight(night, night.end)).toEqual([]);
});
it("distinguishes a missing source from a complete empty result", () => {
  expect(sources(coverage(archive))).toContain("EMSC unavailable");
  const empty = { count: 0, truncated: false };
  expect(coverage({ ...archive, readings: [], answered: { usgs: empty, emsc: empty } })).toBe("++");
  expect(coverage({ ...archive, answered: { usgs: null, emsc: null } })).toBe("??");
  expect(featuredQuake(archive, 5)).toMatchObject({ at: quake.time, scale: "mww", magnitude: 5.7 });
});
it("freezes three stops within seven complete UTC days and rejects mismatched reports", () => {
  const week: Week = { end, stop: 1, coverage: coverage(archive), quake: featuredQuake(archive, 5) };
  const url = new URL(weekPath(week), origin);
  const restored = readWeek(url.pathname, url.hash, end + 8 * day);
  expect(restored).toEqual(week);
  const stops = weekStops(restored!);
  expect(stops).toHaveLength(3);
  expect(stops.every((s) => s.when >= end - 7 * day && s.when < end)).toBe(true);
  expect(readWeek(url.pathname, url.hash, end - 1)).toBeNull();
  expect(readWeek(url.pathname, "#v1=broken", end)).toBeNull();
  const bad = new URL(weekPath({ ...week, coverage: "??" }), origin);
  expect(readWeek(bad.pathname, bad.hash, end)).toBeNull();
});
it("only accepts aggregate feature events without identifying fields", () => {
  for (const name of ["pair_compared", "week_completed", "reminder_created", "postcard_created"]) {
    expect(isBrowserAnalyticsEvent({ name })).toBe(true);
    expect(isBrowserAnalyticsEvent({ name, city: "Seoul" })).toBe(false);
    expect(isBrowserAnalyticsEvent({ name, at: end })).toBe(false);
  }
});

it("only offers future local reminders for real events", () => {
  const at = Date.UTC(2026, 11, 21, 18);
  const cityEvents = (city: string, now = at) => {
    const night = evening(byName(city), now);
    const events = sightsTonight(night, now);
    return reminders(night, now, events[0], events);
  };
  const ny = cityEvents("New York");
  expect(ny.map((e) => e.body)).toContain("Ursids");
  expect(ny.map((e) => e.body)).not.toContain("Solar eclipse");
  const night = evening(byName("New York"), at);
  const rise = ny.find((e) => e.body === "Sunrise")!;
  expect(rise.when).toBe(night.end);
  expect(calendar(night, rise, 30, at)).toContain("SUMMARY:Sunrise in New York");
  expect(cityEvents("Tromsø").map((e) => e.body)).not.toContain("Sunrise");
  expect(cityEvents("London").map((e) => e.body)).toContain("Solar eclipse");
  expect(cityEvents("London", Date.UTC(2027, 7, 3)).map((e) => e.body)).not.toContain("Solar eclipse");
});

it("keeps a sunset after midnight with the preceding evening through sunrise", () => {
  const city = byName("Reykjavík"),
    at = Date.UTC(2026, 5, 22, 0, 1);
  const night = evening(city, at);
  expect(night.day).toBe("2026-06-21");
  expect(night.start).toBe(Date.UTC(2026, 5, 22, 0, 4));
  expect(cityNightOpening(city, at).nightStart).toBe(night.start);
  expect(evening(city, night.end - 1).day).toBe(night.day);
  expect(evening(city, night.end).day).toBe("2026-06-22");
});

it("keeps future sights fixed between ticks and disambiguates calendar events in a shared time zone", () => {
  const city = byName("Los Angeles");
  const night = evening(city, Date.UTC(2026, 11, 31, 20));
  const now = night.start + 3600000;
  const sights = sightsTonight(night, now);
  expect(sights.length).toBeGreaterThan(0);
  expect(sightsTonight(night, now + 60000)).toEqual(sights);
  const sameTime = { when: Date.UTC(2027, 0, 1, 7, 10), body: "Moon" };
  const key = (name: string, minutes: number) =>
    calendar(evening(byName(name), now), sameTime, minutes, now).match(/^UID:.+$/m)?.[0];
  expect(key(city.name, 30)).toBeTruthy();
  expect(key(city.name, 30)).toEqual(key(city.name, 60));
  expect(key(city.name, 30)).not.toEqual(key("San Francisco", 30));
  const entry = calendar(night, sameTime, 30, now);
  expect(entry).toContain("DTSTART:20270101T071000Z");
  expect(entry).toContain("DTEND:20270101T074000Z");
  expect(entry).toContain("TRIGGER:-PT30M");
});
