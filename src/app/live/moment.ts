import type { Snapshot } from "./snapshot";
import type { Reading } from "../../data/types";
import { subsolarPoint, sunElevation, solarHour } from "../../geo/sun";
import { parsePlace } from "../arrival";
import { magnitude, place, depth, SOURCE_NAMES } from "../format";
import type { DiscoveriesData } from "../visitor/Discoveries";

export interface Viewpoint {
  name: string;
  lon: number;
  lat: number;
  clock: string;
  tag: string;
  description: string;
  source: string;
  note: string;
  report?: string;
}

export function editionDate(at: number, weekday = false) {
  return new Date(at).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: weekday ? "long" : "short",
    year: "numeric",
    ...(weekday ? ({ weekday: "long" } as const) : {}),
  });
}

export function utc(at: number) {
  return new Date(at).toISOString().slice(11, 16) + " UTC";
}

function sky(lon: number, lat: number, at: number) {
  const elevation = sunElevation(lon, lat, at);
  const morning = solarHour(lon, at) < 12;
  const phase = elevation >= 0 ? "daylight" : elevation < -18 ? "night" : morning ? "dawn" : "dusk";
  const angle = Math.round(Math.abs(elevation));
  return {
    phase,
    position:
      angle === 0 ? "on the horizon" : angle + "° " + (elevation > 0 ? "above" : "below") + " the horizon",
  } as const;
}

function city(name: string, lon: number, lat: number, timeZone: string, at: number): Viewpoint {
  const clock = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(at);
  const { phase, position } = sky(lon, lat, at);
  return {
    name,
    lon,
    lat,
    clock,
    tag: clock,
    description: `At ${clock} in ${name}, the Sun was ${position}. It was ${phase} here.`,
    source: "Solar position · Calculated",
    note: `The Sun was ${position} at ${clock} local time. The city lights are from a static atlas.`,
  };
}

function region(reading: Reading) {
  const full = place(reading.place).trim();
  if (/northern mid-atlantic ridge/i.test(full)) return "North Atlantic";
  const locality = (parsePlace(full)?.name ?? full).replace(
    /^near the (?:north|south|east|west) coast of /i,
    "",
  );
  const parts = locality.split(",").map((part) => part.trim());
  return parts.find((part) => part.length > 1 && part.length <= 17 && !/\d/.test(part)) || "Epicenter";
}

function quake(reading: Reading, key?: string): Viewpoint {
  const { lon, lat, time, scale } = reading;
  const { phase, position } = sky(lon, lat, time);
  const agency = SOURCE_NAMES[reading.source];
  const tag = magnitude(reading);
  const light = { dawn: "At dawn", daylight: "In daylight", dusk: "At dusk", night: "At night" };
  const detail = Number.isFinite(reading.depthKm) ? ` ${depth(reading)} below the surface` : "";
  return {
    name: region(reading),
    lon,
    lat,
    clock: utc(time),
    tag,
    ...(key ? { report: key } : {}),
    description: `${light[phase]}, a magnitude ${reading.magnitude.toFixed(1)} earthquake struck${detail}.`,
    source: [agency, scale === "unknown" ? "" : scale, "Recorded"].filter(Boolean).join(" · "),
    note: `${tag} · ${place(reading.place) || "Unnamed region"}. Depth ${depth(reading)}. The Sun was ${position}.`,
  };
}

function lead(snapshot: Snapshot, key?: string): Viewpoint {
  const { at } = snapshot;
  if (snapshot.kind === "solar") return city("New York", -74.006, 40.713, "America/New_York", at);
  if (snapshot.kind === "quake")
    return quake({ ...snapshot, kind: "earthquake", time: at, receivedAt: at }, key);
  const { lon, lat } = snapshot;
  const base = { lon, lat, clock: utc(at) };
  if (snapshot.kind === "aurora") {
    const tag = snapshot.probability + "%";
    return {
      ...base,
      name: lat >= 0 ? "Northern sky" : "Southern sky",
      tag,
      description: `NOAA’s model put the chance of aurora here at ${tag}. Clouds could still hide it from view.`,
      source: "NOAA · OVATION · Forecast",
      note: `The model predicted a ${tag} chance of aurora at this point on Earth’s night side. This is a forecast, not a confirmed sighting.`,
    };
  }
  const { name, source, peakKmh } = snapshot;
  const named = name && name.toLowerCase() !== "unnamed";
  const title = named && name.length <= 17 ? place(name) : "Tropical cyclone";
  const wind =
    peakKmh === null
      ? "No peak wind speed was reported."
      : `Its strongest reported winds reached ${Math.round(peakKmh)} km/h over the life of the storm.`;
  return {
    ...base,
    name: title,
    tag: "Cyclone",
    description: `A tropical cyclone was reported here. ${wind}`,
    source: [source, "GDACS", "Storm report"].filter(Boolean).join(" · "),
    note: `${named ? place(name) : "Tropical cyclone"} · Last reported position at ${utc(at)}. ${wind}`,
  };
}

export function makeMoment({ now, quake: highlight }: Pick<DiscoveriesData, "now" | "quake">) {
  if (!highlight?.key || !highlight.reading) return snapshotMoment({ kind: "solar", at: now });
  const { source, id, lon, lat, time: at, place, scale, magnitude, depthKm } = highlight.reading;
  return snapshotMoment(
    { kind: "quake", at, source, id, lon, lat, place, scale, magnitude, depthKm },
    highlight.key,
  );
}

export function snapshotMoment(snapshot: Snapshot, key?: string) {
  const { at } = snapshot;
  const { lon, lat } = subsolarPoint(at);
  const noon: Viewpoint = {
    name: "Solar noon",
    lon,
    lat,
    tag: "90°",
    clock: "12 PM solar",
    description:
      "At this point on Earth, the Sun was directly overhead. A vertical post would cast no sideways shadow.",
    source: "Solar position · Calculated",
    note: "This point follows the Sun as Earth rotates. The clock here shows apparent solar time, which can differ from local civil time.",
  };
  const stops = [lead(snapshot, key), noon, city("Tokyo", 139.69, 35.68, "Asia/Tokyo", at)] as const;
  return { at, stops, snapshot, recorded: snapshot.kind === "quake" || snapshot.kind === "storm" };
}
export type LiveMoment = ReturnType<typeof makeMoment>;
