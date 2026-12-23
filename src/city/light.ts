import { civilDayBounds, daylightAt, solarChanges, solarNoon, type SkyCity } from "../geo/nightWindow";

export function sunlight(city: SkyCity, now: number) {
  const [start, end] = civilDayBounds(city, now);
  const noon = solarNoon(city, (start + end) / 2);
  let sunrise: number | null = null,
    sunset: number | null = null;
  let light = daylightAt(city, start),
    since = start,
    length = 0;
  const changes = [...solarChanges(city, start, end)];
  for (const { at } of changes) {
    if (light) {
      sunset = at;
      length += at - since;
    } else {
      sunrise = at;
      since = at;
    }
    light = !light;
  }
  if (light) length += end - since;
  return { start, end, changes, sunrise, noon, sunset, minutes: Math.round(length / 60000) };
}
