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

function quake(reading: Reading, key: string): Viewpoint {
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
    report: key,
    description: `${light[phase]}, a magnitude ${reading.magnitude.toFixed(1)} earthquake struck${detail}.`,
    source: [agency, scale === "unknown" ? "" : scale, "Recorded"].filter(Boolean).join(" · "),
    note: `${tag} · ${place(reading.place) || "Unnamed region"}. Depth ${depth(reading)}. The Sun was ${position}.`,
  };
}

export function makeMoment({ now, quake: highlight }: Pick<DiscoveriesData, "now" | "quake">) {
  const report = highlight?.reading && highlight.key ? quake(highlight.reading, highlight.key) : null;
  const at = highlight?.key && highlight.reading ? highlight.reading.time : now;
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
  const stops = [
    report ?? city("New York", -74.006, 40.713, "America/New_York", at),
    noon,
    city("Tokyo", 139.69, 35.68, "Asia/Tokyo", at),
  ] as const;
  return { at, stops, recorded: !!report };
}
export type LiveMoment = ReturnType<typeof makeMoment>;
