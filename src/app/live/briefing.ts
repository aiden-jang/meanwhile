import type { SkyCity } from "../../geo/tonight";
import { daylightChange, day } from "./replayWindow";
import type { HazardReport } from "../visitor/hazardReport";

export function localClock(city: SkyCity, t: number) {
  return new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: city.zone });
}

export function lastLight(city: SkyCity, from: number, now: number) {
  if (!from || from >= now) return null;
  // Consecutive sunrises or sunsets can be less than 24 hours apart.
  let latest = null;
  let cursor = Math.max(from, now - day);
  while (cursor < now) {
    const change = daylightChange(city, cursor);
    if (!change.at || change.at <= cursor || change.at > now) break;
    latest = change;
    cursor = change.at;
  }
  return latest;
}

export function cityStory(
  city: SkyCity,
  previous: number,
  now: number,
  quake?: Pick<HazardReport, "at" | "value">,
  light = daylightChange(city, now),
) {
  const since = Math.max(previous, now - day);
  const stamp = (at: number) => {
    const date = (t: number) =>
      new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: city.zone });
    return localClock(city, at) + (date(at) === date(now) ? "" : " on " + date(at));
  };
  if (previous && quake?.at && quake.at > since && quake.at <= now)
    return "Nearby earthquake at " + stamp(quake.at) + " · " + quake.value + ". " + light.description;
  const recent = lastLight(city, previous, now);
  return recent?.displayAt
    ? recent.event + " was at " + stamp(recent.displayAt) + ". " + light.description
    : light.description;
}
