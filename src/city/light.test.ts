import { daylightChange } from "../app/live/replayWindow";
import { expect, it } from "vitest";
import { skyCities } from "../app/tonight/cities";
import { byName, readRoute } from "../app/live/paths/links";
import { civilDayBounds, localNight } from "../geo/nightWindow";
import { sunlight } from "./light";
import { slug } from "./slug";

it("bounds daylight by the city's civil day across both New York clock changes", () => {
  const ny = byName("New York");
  for (const [at, hours] of [
    [Date.UTC(2026, 2, 8, 16), 23],
    [Date.UTC(2026, 10, 1, 16), 25],
  ]) {
    const [start, end] = civilDayBounds(ny, at);
    expect(end - start).toBe(hours * 3600000);
    const { sunrise, noon, sunset, minutes } = sunlight(ny, at);
    expect(sunrise).toBeGreaterThan(start);
    expect(sunrise).toBeLessThan(noon);
    expect(sunset).toBeGreaterThan(noon);
    expect(sunset).toBeLessThan(end);
    expect(minutes).toBe(Math.round((sunset! - sunrise!) / 60000));
  }
});
it("handles midnight sun and polar night", () => {
  const city = byName("Tromsø");
  for (const [month, minutes] of [
    [5, 1440],
    [11, 0],
  ])
    expect(sunlight(city, Date.UTC(2026, month, 21, 12))).toMatchObject({
      sunrise: null,
      sunset: null,
      minutes,
    });
});
it("opens Seven nights in each supported city", () => {
  for (const { name } of skyCities)
    expect(readRoute({ pathname: "/share/tonight/" + slug(name) + "/", hash: "" }, 0)).toEqual({
      page: "tonight",
      city: name,
    });
  expect(readRoute({ pathname: "/share/tonight/unknown/", hash: "" }, 0)).toBeNull();
});

it.each(["2026-01-08", "2026-03-25", "2026-04-28"])(
  "agrees with Live and the night planner at minute boundaries on %s",
  (day) => {
    const city = byName("New York");
    const [start] = civilDayBounds(city, Date.parse(day + "T12:00Z"));
    const { sunrise, sunset } = sunlight(city, start);
    const rise = daylightChange(city, start + 12345);
    const set = daylightChange(city, sunrise!);
    expect(rise).toMatchObject({ event: "Sunrise", at: sunrise, displayAt: localNight(city, start - 1).end });
    expect(set).toMatchObject({ event: "Sunset", at: sunset, displayAt: localNight(city, start).start });
    expect(rise.displayAt).toBe(Math.round(sunrise! / 60000) * 60000);
    expect(set.displayAt).toBe(Math.round(sunset! / 60000) * 60000);
  },
);

it("keeps the first sunrise and final sunset at the edges of polar night", () => {
  const city = byName("Tromsø");
  const january = Date.UTC(2026, 0, 15, 12),
    november = Date.UTC(2026, 10, 27, 12);
  const dawn = sunlight(city, january).sunrise!,
    dusk = sunlight(city, november).sunset!;
  expect(dawn).toBeGreaterThan(0);
  expect(dusk).toBeGreaterThan(0);
  expect(localNight(city, january - 86400000)).toMatchObject({
    sunrise: true,
    sunset: false,
    end: Math.round(dawn / 60000) * 60000,
  });
  expect(localNight(city, november)).toMatchObject({
    sunrise: false,
    sunset: true,
    start: Math.round(dusk / 60000) * 60000,
  });
});

it("accepts the short planner URL only for supported city slugs", () => {
  const read = (slug: string) => readRoute({ pathname: "/share/tonight/" + slug, hash: "" }, 0);
  expect(read("sao-paulo")).toEqual({ page: "tonight", city: "São Paulo" });
  for (const malformed of ["", "unknown", "sao-paulo//", "sao-paulo/extra", "%2f", "sao-paulo?"])
    expect(read(malformed)).toBeNull();
});

it.each([
  ["Reykjavík", "2026-06-29"],
  ["Tromsø", "2027-07-28"],
])("keeps both sunsets and the daylight between them in %s on %s", (name, date) => {
  const city = byName(name);
  const { start, changes, end, minutes } = sunlight(city, Date.parse(date + "T12:00:00Z"));
  expect(changes.map((c) => c.event)).toEqual(["Sunset", "Sunrise", "Sunset"]);
  const [first, rise, last] = changes;
  expect(first.displayAt).toBe(localNight(city, start - 1).start);
  expect(last.displayAt).toBe(localNight(city, start).start);
  expect(last.at).toBeLessThan(end);
  expect(minutes).toBe(Math.round((first.at - start + last.at - rise.at) / 60000));
});
