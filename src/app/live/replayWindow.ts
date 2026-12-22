import type { Store } from "../../data/store";
import type { Reading, SourceId } from "../../data/types";
import type { FeedSnapshot } from "../feed";
import { distanceKm } from "../../geo/sphere";
import type { SkyCity } from "../../geo/tonight";
import { sunElevation } from "../../geo/sun";
import { reportForQuake } from "../visitor/hazardReport";

export const day = 86400000;
type Coverage = Pick<FeedSnapshot, "statuses" | "covered" | "archive" | "seedFailed">;
export function replayWindow(
  store: Pick<Store, "forEach" | "capacity" | "size">,
  snapshot: Coverage,
  end: number,
) {
  const start = end - day;
  const complete = (id: SourceId, from: number) =>
    !snapshot.archive &&
    store.size() < store.capacity &&
    snapshot.statuses[id].kind === "live" &&
    !snapshot.seedFailed[id] &&
    (snapshot.covered[id] ?? Infinity) <= from;
  const agency = (["usgs", "emsc"] as const).find((id) => complete(id, start - day));
  const events: Reading[] = [];
  let today = 0,
    previous = 0;
  if (!snapshot.archive)
    store.forEach(({ readings }) => {
      const usable = readings.filter(
        (r) => r.kind === "earthquake" && r.magnitude >= 3.5 && r.time <= end && r.time > start - day,
      );
      const match = usable.find((r) => r.source === agency);
      if (match) {
        if (match.time > start) today++;
        else previous++;
      }
      for (const r of usable) if (r.time > start) events.push(r);
    });
  events.sort((a, b) => a.time - b.time);
  return {
    start,
    end,
    events,
    partial: !complete("usgs", start) || !complete("emsc", start),
    comparison: agency ? { agency, today, previous } : null,
  };
}

export function replayStops(events: Reading[]) {
  let next = -Infinity;
  return events.filter((r) => {
    if (r.time < next) return false;
    next = r.time + day / 8;
    return true;
  });
}

export function nearby(store: Pick<Store, "forEach">, city: SkyCity, from: number, until: number) {
  const list: ReturnType<typeof reportForQuake>[] = [];
  store.forEach((q) => {
    const r = q.primary;
    if (
      r.kind === "earthquake" &&
      r.time > from &&
      r.time <= until &&
      distanceKm(city.lon, city.lat, r.lon, r.lat) <= 300
    )
      list.push(reportForQuake(q));
  });
  return list.sort((a, b) => b.at! - a.at!).slice(0, 3);
}
export function daylightChange(city: SkyCity, now: number) {
  const altitude = (at: number) => sunElevation(city.lon, city.lat, at);
  const lit = altitude(now) >= -0.833;
  for (let at = now + 600000; at <= now + day; at += 600000) {
    if (altitude(at) >= -0.833 === lit) continue;
    let lo = at - 600000,
      hi = at;
    while (hi - lo > 1000) {
      const mid = (lo + hi) / 2;
      if (altitude(mid) >= -0.833 === lit) lo = mid;
      else hi = mid;
    }
    const minutes = Math.ceil((hi - now) / 60000);
    return {
      event: lit ? "Sunset" : "Sunrise",
      at: hi,
      description:
        (lit ? "Sunset" : "Sunrise") +
        " in " +
        (minutes >= 60 ? Math.floor(minutes / 60) + "h " : "") +
        (minutes % 60) +
        "m.",
    };
  }
  return {
    event: null,
    at: null,
    description: lit
      ? "The Sun stays above the horizon for the next 24 hours."
      : "The Sun stays below the horizon for the next 24 hours.",
  };
}
