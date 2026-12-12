import { expect, it } from "vitest";
import { localNight, skyBodies } from "../../geo/tonight";
import { skyCities } from "./cities";
import { skyOpening } from "./skyOpening";

const city = skyCities.find(({ name }) => name === "New York")!;
const night = localNight(city, Date.parse("2026-11-25T18:00:00Z"));
const selected = {
  city: city.name,
  at: Date.parse("2026-11-26T04:18:00Z"),
  look: { azimuth: 107, altitude: 57 },
  target: "Moon",
  trail: true,
};

it("restores the same lunar reading and independent bearing after a midnight crossing in UTC", () => {
  const view = skyOpening(city, night, selected);
  expect(view).toMatchObject({
    at: selected.at,
    nightStart: night.start,
    targetName: "Moon",
    look: selected.look,
    bodies: skyBodies(city, selected.at),
    nightTrail: { following: false },
  });
  const moon = view.bodies[0]!;
  expect(moon.lit).toBe(96);
  expect(Math.round(moon.altitude)).toBe(62);
  expect(skyOpening(city, night, { ...selected, following: true }).nightTrail?.following).toBe(true);
});

it("uses this night’s opening when the saved instant is outside its window", () => {
  expect(skyOpening(city, night, { ...selected, at: night.end + 60_000 })).toEqual(skyOpening(city, night));
});
