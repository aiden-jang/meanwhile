import { describe, expect, it } from "vitest";
import { horizontal } from "../../geo/tonight";
import { meteorCalendar } from "./meteorCalendar";
import { radiantGround, radiantLook } from "./meteorSky";
import { skyStoryMoment } from "./skyMoment";

const shower = meteorCalendar.find((entry) => entry.name === "Geminids")!;
const at = Date.UTC(2026, 11, 14, 6, 4);
const ground = radiantGround(shower, at);
const observer = { ...ground, name: "Overhead point", zone: "UTC" };

describe("radiant on Earth", () => {
  it("places the sky radiant at the zenith of its geographic location", () => {
    expect(radiantLook(observer, shower, at).altitude).toBeCloseTo(90, 5);
    expect(horizontal(observer, ground).altitude).toBeCloseTo(90, 5);
  });

  it("carries the overhead point west as Earth rotates, including across the date line", () => {
    for (let hour = 0; hour < 24; hour++) {
      const previous = radiantGround(shower, at + hour * 3_600_000);
      const next = radiantGround(shower, at + (hour + 1) * 3_600_000);
      expect((previous.lon - next.lon + 360) % 360).toBeCloseTo(15.041, 3);
      expect(next.lat).toBe(previous.lat);
    }
  });

  it("preserves Map, shower and exact minute in the shared reading", () => {
    const moment = skyStoryMoment("meteors", {
      city: "New York",
      at,
      look: { azimuth: 144, altitude: 27 },
      shower: shower.day,
      map: true,
    });
    expect(moment.map).toBe(true);
    expect(moment.at).toBe(at);
    expect(moment.choice).toBe(shower.day);
  });
});
