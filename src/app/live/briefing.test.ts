import { expect, it } from "vitest";
import { byName } from "./paths/links";
import { cityStory, lastLight } from "./briefing";
import { day, daylightChange } from "./replayWindow";

const ny = byName("New York");
const now = Date.UTC(2026, 11, 22, 18);
const hour = 3600000;
it("covers the most recent transition even when both sunset and sunrise have passed", () => {
  expect(lastLight(ny, now - 4 * day, now)?.event).toBe("Sunrise");
  expect(lastLight(ny, now - hour, now)).toBeNull();
  expect(cityStory(ny, now - day, now)).toMatch(/^Sunrise was at .*AM\. Sunset in /);
  expect(cityStory(ny, 0, now)).toBe(daylightChange(ny, now).description);
});
it.each([
  ["2026-03-18T11:03:00Z", "Sunrise"],
  ["2026-09-22T22:53:30Z", "Sunset"],
])("keeps the latest of three daylight changes in 24 hours at %s", (time, event) => {
  const at = Date.parse(time);
  const latest = lastLight(ny, at - day, at);
  expect(latest?.event).toBe(event);
  expect(latest?.at).toBeGreaterThan(at - 60000);
});
it("dates an evening on the previous local day after midnight", () => {
  const afterMidnight = Date.UTC(2026, 11, 22, 6);
  expect(cityStory(ny, afterMidnight - 12 * hour, afterMidnight)).toMatch(
    /Sunset was at .*PM on 21 Dec\. Sunrise in /,
  );
});
it("does not imply a solar transition during a polar night", () => {
  const city = byName("Tromsø");
  expect(lastLight(city, now - day, now)).toBeNull();
  expect(cityStory(city, now - day, now)).toBe(daylightChange(city, now).description);
});
it("only features a local quake after the visit within the rolling day", () => {
  const value = "mb 4.1";
  expect(cityStory(ny, now - 2 * hour, now, { at: now - hour, value })).toContain(
    "Nearby earthquake at 12:00 PM · mb 4.1.",
  );
  for (const at of [now - 2 * hour, now + 1, null])
    expect(cityStory(ny, now - 2 * hour, now, { at, value })).not.toContain(value);
  expect(cityStory(ny, now - 3 * day, now, { at: now - day, value })).not.toContain(value);
  expect(cityStory(ny, 0, now, { at: now - hour, value })).not.toContain(value);
});

it("rounds the displayed time without moving a sunrise across the replay cursor", () => {
  const from = Date.UTC(2026, 0, 8, 12);
  const rise = daylightChange(ny, from);
  expect(rise.displayAt).toBe(Date.UTC(2026, 0, 8, 12, 20));
  expect(rise.at).toBeLessThan(rise.displayAt!);
  expect(lastLight(ny, from, rise.at! - 1)).toBeNull();
  expect(lastLight(ny, from, rise.at!)).toMatchObject({ event: "Sunrise", at: rise.at });
  expect(cityStory(ny, from, rise.at!)).toContain("Sunrise was at 7:20 AM.");
});
