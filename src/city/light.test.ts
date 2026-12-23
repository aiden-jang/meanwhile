import { expect, it } from "vitest";
import { skyCities } from "../app/tonight/cities";
import { byName, readRoute } from "../app/live/paths/links";
import { civilDayBounds } from "../geo/nightWindow";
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
