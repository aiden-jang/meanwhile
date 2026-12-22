import { moonPosition, moonRadii } from "../../geo/moon";
import { sunElevation } from "../../geo/sun";
import {
  horizontal,
  localNight,
  localNightOn,
  skyBodies,
  type SkyCity,
  type SkyLook,
} from "../../geo/tonight";
import { auroraAt, type Aurora } from "../../sources/aurora";
import { currentForecast } from "../../sources/auroraRoute";
import { meteorCalendar } from "../tonight/meteorCalendar";
import { radiantLook } from "../tonight/meteorSky";
import { skyDirection, skyTargets } from "../tonight/skyTargets";

const minute = 60000;
function moonrise(city: SkyCity, start: number, end: number) {
  const up = (at: number) => {
    const moon = moonPosition(at);
    return horizontal(city, moon, moonRadii(moon.distanceKm)).altitude >= 0;
  };
  let above = up(start);
  for (let at = start + 5 * minute; at <= end; at += 5 * minute) {
    const next = up(at);
    if (next && !above) {
      while (up(at - minute)) at -= minute;
      return at;
    }
    above = next;
  }
  return null;
}
export function evening(city: SkyCity, now: number) {
  const yesterday = now - 86400000;
  const prior = localNight(city, yesterday);
  // In Reykjavík the evening's sunset can fall just after midnight.
  const continuing = now >= prior.start && now < prior.end;
  const night = continuing ? prior : localNight(city, now);

  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: city.zone }).format(continuing ? yesterday : now);
  return eveningFor(city, now, day, night);
}
export function eveningFor(city: SkyCity, now: number, day: string, night = localNightOn(city, day)) {
  const { start, end } = night;
  const clock = new Intl.DateTimeFormat("en-US", { timeZone: city.zone, hour: "numeric", minute: "2-digit" });
  return {
    ...night,
    city,
    day,
    clock: clock.format,
    shower: meteorCalendar.find((m) => m.day === day),
    rise: moonrise(city, start - 12 * 60 * minute, end),
    initial: Math.min(end, now >= start ? Math.floor(now / minute) * minute : start + 120 * minute),
  };
}
export type Evening = ReturnType<typeof evening>;
type Sight = SkyLook & { name: string; kind: "body" | "meteor" | "aurora" | "horizon"; lit?: number | null };
export function skyReading(
  night: Evening,
  when: number,
  selected: string,
  forecast: Aurora | null,
  now: number,
) {
  const { city, shower, clock } = night;
  const sun = sunElevation(city.lon, city.lat, when);
  const bodies = skyBodies(city, when);
  const sights: Sight[] = skyTargets(bodies).visible.map((b) => ({ ...b, kind: "body" }));
  if (shower && sun < -6) {
    const look = radiantLook(city, shower, when);
    if (look.altitude > 0) sights.push({ ...look, name: shower.name, kind: "meteor" });
  }
  const valid =
    forecast &&
    currentForecast(forecast, now) &&
    Math.abs(forecast.forecastAt - when) <= 15 * minute &&
    sun < -6;
  const probability = valid ? auroraAt(forecast, city.lon, city.lat) : 0;
  if (probability > 0)
    sights.push({ name: "Aurora", kind: "aurora", azimuth: city.lat >= 0 ? 0 : 180, altitude: 30 });
  const target: Sight = sights.find((s) => s.name === selected) ??
    sights[0] ?? { name: "Horizon", kind: "horizon", azimuth: city.lat >= 0 ? 0 : 180, altitude: 0 };
  const dir = skyDirection(target.azimuth),
    alt = Math.round(target.altitude);
  const moon = target.name === "Moon";
  let title = "Look " + dir + " for " + (moon ? "the Moon" : target.name) + ".";
  let copy = (moon ? target.lit + "% lit · " : "") + alt + "° above the horizon.";
  if (target.kind === "horizon") {
    title = "A quiet stretch of sky.";
    copy = "The Moon and planets are below the horizon. Try a different time.";
  } else if (target.kind === "aurora" && forecast) {
    title = "Aurora forecast.";
    copy =
      "NOAA estimates " +
      probability +
      "% aurora probability over " +
      city.name +
      " at " +
      clock(forecast.forecastAt) +
      ". Visibility depends on local conditions.";
  } else if (target.kind === "meteor") {
    title = "Look for the " + target.name + ".";
    copy =
      "The radiant is " +
      alt +
      "° up to the " +
      dir +
      ". " +
      (bodies[0].altitude > 0 && bodies[0].lit! > 50
        ? "Moonlight may hide faint meteors."
        : "Find a dark spot with a wide view.");
  } else if (sun >= -6) {
    title = (moon ? "The Moon" : target.name) + " is to the " + dir + ".";
    copy += sun >= 0 ? " Daylight may obscure it." : " Twilight may obscure it.";
  } else if (!moon) copy += " Look for a steady " + (target.name === "Mars" ? "red " : "") + "light.";
  return { bodies, target, sights, title, copy, sun };
}
export type SkyReading = ReturnType<typeof skyReading>;
