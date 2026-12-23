import { civilDayBounds, type SkyCity } from "../geo/nightWindow";
import { solarHour, sunElevation } from "../geo/sun";

export function sunlight(city: SkyCity, now: number) {
  const [start, end] = civilDayBounds(city, now);
  const lit = (t: number) => sunElevation(city.lon, city.lat, t) >= -0.833;
  let noon = (start + end) / 2;
  for (let i = 0; i < 3; i++) noon += (12 - solarHour(city.lon, noon)) * 3600000;
  let sunrise: number | null = null,
    sunset: number | null = null;
  let light = lit(start),
    since = start,
    length = 0;
  for (let t = start + 60000; t <= end; t += 60000) {
    if (lit(t) === light) continue;
    let lo = t - 60000,
      hi = t;
    while (hi - lo > 1000) {
      const mid = (lo + hi) / 2;
      if (lit(mid) === light) lo = mid;
      else hi = mid;
    }
    if (light) {
      sunset = hi;
      length += hi - since;
    } else {
      sunrise = hi;
      since = hi;
    }
    light = !light;
  }
  if (light) length += end - since;
  return { sunrise, noon, sunset, minutes: Math.round(length / 60000) };
}
