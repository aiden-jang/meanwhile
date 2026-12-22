import { useEffect, useState } from "react";
import { fetchArchive, type Archive } from "../../../sources/archive";
import { sunElevation } from "../../../geo/sun";
import { skyBodies } from "../../../geo/tonight";
import { meteorCalendar } from "../../tonight/meteorCalendar";
import { day } from "../replayWindow";
import { byName, type Quake, type Week } from "./links";
import { utc } from "../moment";

export function useArchive(from: number | null, to: number, min: number) {
  const [result, save] = useState<Archive | null>(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (from === null) return;
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), 12000);
    void fetchArchive(from, to, min, (url) => fetch(url, { signal: controller.signal })).then((data) => {
      clearTimeout(timer);
      if (active) save(data);
    });
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [from, to, min, attempt]);
  const current = result?.from === from && result.to === to ? result : null;
  return {
    current,
    reload: () => {
      save(null);
      retry((n) => n + 1);
    },
  };
}
export function coverage({ answered }: Archive) {
  return [answered.usgs, answered.emsc].map((a) => (!a ? "?" : a.truncated ? "!" : "+")).join("");
}
export function sources(code: string) {
  return ["USGS", "EMSC"]
    .map((s, i) => s + " " + (code[i] === "?" ? "unavailable" : code[i] === "!" ? "partial" : "answered"))
    .join(" · ");
}
export function featuredQuake(data: Archive, min: number): Quake | null {
  const rows = data.readings.filter(
    (r) => r.kind === "earthquake" && r.magnitude >= min && r.time >= data.from && r.time < data.to,
  );
  rows.sort((a, b) => b.magnitude - a.magnitude || a.time - b.time);
  const r = rows[0];
  if (!r) return null;
  const { time, source, id, place, scale, depthKm, magnitude, lat, lon } = r;
  return { kind: "quake", at: time, source, id, place, scale, depthKm, magnitude, lat, lon };
}
export function report(q: Quake) {
  const site = q.place || "Recorded epicenter";
  return {
    lon: q.lon,
    lat: q.lat,
    when: q.at,
    title: "M " + q.magnitude.toFixed(1),
    site,
    source: q.source.toUpperCase() + " · " + q.scale,
    summary: "A magnitude " + q.magnitude.toFixed(1) + " earthquake at " + utc(q.at) + " · " + site + ".",
    note: site + (Number.isFinite(q.depthKm) ? " · " + q.depthKm + " km deep" : " · Depth unavailable"),
  };
}
function sunlight(name: string, when: number) {
  const city = byName(name);
  const elevation = sunElevation(city.lon, city.lat, when);
  const degrees = Math.round(Math.abs(elevation));
  return {
    ...city,
    when,
    site: name,
    title: name,
    source: "Calculated sunlight",
    summary:
      "In " +
      name +
      ", the Sun was " +
      degrees +
      "° " +
      (elevation >= 0 ? "above" : "below") +
      " the horizon.",
    note: "Calculated from the solar position at the city center. Terrain and clouds are excluded.",
  };
}
export function weekStops({ end, quake }: Week) {
  const start = end - 7 * day;
  const polar = sunlight("Tromsø", start + 11 * 3600000);
  const middle = quake ? report(quake) : sunlight("Tokyo", start + 3 * day + 8 * 3600000);
  const city = byName("New York");
  const shower = meteorCalendar.find(
    (m) => Date.parse(m.day) + 26 * 3600000 >= start && Date.parse(m.day) + 26 * 3600000 < end,
  );
  const when = shower ? Date.parse(shower.day) + 26 * 3600000 : end - 22 * 3600000;
  const moon = skyBodies(city, when)[0];
  const last = {
    ...city,
    site: city.name,
    when,
    title: shower?.name ?? "Moonlight",
    source: shower ? "IMO meteor calendar" : "Calculated lunar position",
    summary: shower
      ? "The " + shower.name + " reached their forecast peak night in New York."
      : "The Moon was " +
        moon.lit +
        "% lit and " +
        (moon.altitude >= 0 ? "above" : "below") +
        " New York’s horizon.",
    note: shower
      ? "A predicted peak night, with visibility dependent on moonlight and local weather."
      : "Illumination describes the Moon’s phase independently of local visibility.",
  };
  return [polar, middle, last].sort((a, b) => a.when - b.when);
}
