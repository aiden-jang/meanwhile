import { DEG } from "./sphere";
import { solarHour, sunElevation } from "./sun";

export interface SkyCity {
  name: string;
  lon: number;
  lat: number;
  zone: string;
}

export interface SkyLook {
  azimuth: number;
  altitude: number;
}

const HOUR = 3_600_000;
const SUN_EDGE = -0.833;

export function horizontal(
  observer: { lon: number; lat: number },
  body: { lon: number; lat: number },
  distance = Infinity,
): SkyLook {
  const lat = observer.lat * DEG;
  const dec = body.lat * DEG;
  const offset = (body.lon - observer.lon) * DEG;
  const east = Math.cos(dec) * Math.sin(offset);
  const north = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.cos(offset) * Math.sin(lat);
  const up = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(offset) * Math.cos(lat);
  return {
    azimuth: (Math.atan2(east, north) / DEG + 360) % 360,
    altitude: Math.atan2(up - 1 / distance, Math.hypot(east, north)) / DEG,
  };
}

function civilClock(zone: string) {
  const format = new Intl.DateTimeFormat("en", {
    timeZone: zone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  });
  return (at: number) => {
    const parts = Object.fromEntries(
      format.formatToParts(at).map(({ type, value }) => [type, Number(value)]),
    );
    return Date.UTC(parts["year"]!, parts["month"]! - 1, parts["day"]!, parts["hour"]!, parts["minute"]!);
  };
}

function wallTime(clock: (at: number) => number, civil: number) {
  let utc = civil;
  for (let step = 0; step < 3; step++) utc += civil - clock(utc);
  return utc;
}

export function civilDayBounds(city: SkyCity, now: number) {
  const clock = civilClock(city.zone);
  const date = Math.floor(clock(now) / (24 * HOUR)) * 24 * HOUR;
  return [wallTime(clock, date), wallTime(clock, date + 24 * HOUR)] as const;
}

export function daylightAt(city: SkyCity, at: number) {
  return sunElevation(city.lon, city.lat, at) >= SUN_EDGE;
}

// Keep the first millisecond on the new side of the horizon for replay.
// Only labels and minute-based plans use the nearest minute.
export function* solarChanges(city: SkyCity, start: number, end: number) {
  let lit = daylightAt(city, start);
  for (let from = start; from < end;) {
    const to = Math.min(from + 300_000, end);
    const next = daylightAt(city, to);
    if (next !== lit) {
      let lo = from,
        hi = to;
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (daylightAt(city, mid) === lit) lo = mid;
        else hi = mid;
      }
      yield {
        event: lit ? ("Sunset" as const) : ("Sunrise" as const),
        at: hi,
        displayAt: Math.round(hi / 60_000) * 60_000,
      };
      lit = next;
    }
    from = to;
  }
}

export function currentNight(city: SkyCity, now: number) {
  // Reykjavík can have the previous evening's sunset just after midnight.
  const yesterday = civilDayBounds(city, now)[0] - 1;
  const previous = localNight(city, yesterday);
  return now < previous.end
    ? { night: previous, date: yesterday }
    : { night: localNight(city, now), date: now };
}

export function solarNoon(city: SkyCity, near: number) {
  let noon = near;
  for (let i = 0; i < 3; i++) noon += (12 - solarHour(city.lon, noon)) * HOUR;
  return Math.round(noon);
}

export function localNight(city: SkyCity, now: number) {
  const clock = civilClock(city.zone);
  const civilDay = Math.floor(clock(now) / (24 * HOUR)) * 24 * HOUR;
  // The last day before polar night can end before civil noon.
  const noon = solarNoon(city, wallTime(clock, civilDay + 12 * HOUR));
  const nextNoon = solarNoon(city, wallTime(clock, civilDay + 36 * HOUR));
  let sunset: number | null = null;
  let sunrise: number | null = null;
  for (const change of solarChanges(city, noon, nextNoon)) {
    if (change.event === "Sunset") sunset ??= change.displayAt;
    else {
      sunrise = change.displayAt;
      break;
    }
  }
  const start = sunset ?? wallTime(clock, civilDay + 18 * HOUR);
  const end = sunrise ?? wallTime(clock, civilDay + 30 * HOUR);
  return {
    start,
    end: Math.max(start + 60_000, end),
    sunset: sunset !== null,
    sunrise: sunrise !== null,
  };
}

export function localNightOn(city: SkyCity, day: string) {
  return localNight(city, wallTime(civilClock(city.zone), Date.parse(`${day}T12:00:00Z`)));
}
