import { describe, expect, it } from "vitest";
import { localNightOn } from "../../../geo/nightWindow";
import { localTime, placeDetails, places, recapMoments, validPins } from "./localTime";

const [ny, tokyo, tromso] = places;
const sampleTime = Date.parse("2026-09-24T21:50Z");
describe("My Earth", () => {
  it("keeps the local date, clock and zone at a shared moment", () => {
    expect(localTime(ny, sampleTime)).toMatchObject({ time: "17:50", date: "24 Sep" });
    expect(localTime(tokyo, sampleTime)).toMatchObject({ time: "06:50", date: "25 Sep", zone: "JST" });
    expect(localTime(tromso, sampleTime)).toMatchObject({ time: "23:50", date: "24 Sep" });
    expect(localTime(ny, Date.parse("2026-12-24T21:50Z")).time).toBe("16:50");
    expect(localTime(ny, Date.parse("2026-03-08T06:59Z")).time).toBe("01:59");
    expect(localTime(ny, Date.parse("2026-03-08T07:00Z")).time).toBe("03:00");
  });

  it("shows polar daylight and darkness independently of the local clock", () => {
    const summer = placeDetails(tromso, Date.parse("2026-06-20T22:00Z"));
    const winter = placeDetails(tromso, Date.parse("2026-12-20T23:00Z"));
    expect(summer.caption).toMatch(/Daylight .* above/);
    expect(winter.caption).toMatch(/Night .* below/);
    expect(summer.coordinates).toBe("69° 39′ N  ·  18° 57′ E");
    expect(placeDetails(ny, sampleTime).coordinates).toBe("40° 43′ N  ·  74° 00′ W");
  });

  it("accepts only combinations of known bookmarks", () => {
    for (const value of [-1, 0.5, NaN, Infinity, 8]) expect(validPins(value)).toBe(0);
    expect(validPins(ny.bit | tokyo.bit | tromso.bit)).toBe(7);
    expect(validPins(tokyo.bit | tromso.bit)).toBe(6);
  });
});

describe("Since you left", () => {
  it("shows only crossings since the last visit and only for saved cities", () => {
    const { start, end } = localNightOn(ny, "2026-10-31");
    const list = recapMoments(start - 1, end, ny.bit);
    expect(list.map(({ city, event }) => [city, event])).toEqual([
      ["New York", "Sunset"],
      ["New York", "Sunrise"],
    ]);
    expect(list[0].label).toContain("31 Oct");
    expect(list[1].label).toContain("1 Nov");
    expect(recapMoments(start, end, ny.bit)).toEqual([list[1]]);
    expect(recapMoments(start - 1, end - 1, ny.bit)).toEqual([list[0]]);
  });

  it("takes the last three crossings in chronological order across calendar changes", () => {
    const now = Date.parse("2026-01-01T14:00Z");
    const moments = recapMoments(Date.parse("2025-01-01T00:00Z"), now, 0);
    expect(moments.map(({ city, event }) => [city, event])).toEqual([
      ["Tokyo", "Sunrise"],
      ["Tokyo", "Sunset"],
      ["New York", "Sunrise"],
    ]);
    expect(moments.every(({ label }) => label.startsWith("Calculated"))).toBe(true);
  });

  it("labels every example and never presents placeholder polar hours as actual crossings", () => {
    const now = Date.parse("2026-06-20T22:00Z");
    const examples = recapMoments(undefined, now, 0);
    expect(examples).toHaveLength(3);
    expect(examples.every(({ label }) => label.startsWith("Sample night"))).toBe(true);
    expect(recapMoments(now + 1, now, 0)).toEqual(examples);
    expect(recapMoments(now - 1, now, 0)).toEqual(examples);
    expect(recapMoments(now - 86_400_000, now, tromso.bit)).toEqual(examples);
  });
});
