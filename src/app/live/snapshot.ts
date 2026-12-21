import type { Reading } from "../../data/types";
import type { Cyclone } from "../../sources/cyclones";
import type { OvalPoint } from "../../sources/auroraRoute";

type Quake = Pick<Reading, "source" | "id" | "lon" | "lat" | "place" | "scale" | "magnitude" | "depthKm">;
type Storm = Pick<Cyclone, "name" | "id" | "lon" | "lat" | "peakKmh" | "source">;
export type Snapshot = { at: number } & (
  | { kind: "solar" }
  | ({ kind: "quake" } & Quake)
  | ({ kind: "aurora" } & OvalPoint)
  | ({ kind: "storm" } & Storm)
);

export const labels = {
  quake: "Quake replay",
  aurora: "Aurora forecast",
  storm: "Storm report",
  solar: "Calculated",
};

export interface SharedLive {
  snapshot: Snapshot;
  index: number;
}

export function livePath(path: string) {
  const match = /^\/share\/live\/(quake|storm|solar|aurora)\/(\d{13})\/([0-2])\/?$/.exec(path);
  if (!match) return null;
  const at = Number(match[2]);
  if (at < Date.UTC(2000, 0) || at >= Date.UTC(2100, 0)) return null;
  return { kind: match[1] as Snapshot["kind"], at, index: Number(match[3]) };
}

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}
function plain(value: unknown, limit: number): value is string {
  return typeof value === "string" && value.length <= limit && !/[\p{Cc}\p{Cf}<>]/u.test(value);
}

// The fragment travels with the link. Never restore a store key or a user-supplied description.
export function liveUrl({ snapshot, index }: SharedLive, origin: string) {
  const { kind, at, ...fields } = snapshot;
  const url = new URL(`/share/live/${kind}/${at}/${index}/`, origin);
  url.hash = encodeFragment(fields);
  return url.href;
}

export function encodeFragment(value: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  if (bytes.length > 1536) return "";
  return (
    "v1=" +
    btoa(String.fromCharCode(...bytes))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "")
  );
}

export function decodeFragment(hash: string): unknown {
  if (!/^#v1=[a-zA-Z0-9_-]{2,2048}$/.test(hash)) return null;
  try {
    const raw = atob(hash.slice(4).replaceAll("-", "+").replaceAll("_", "/"));
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))),
    );
  } catch {
    return null;
  }
}

export function readLiveLink(
  { pathname, hash }: Pick<URL, "pathname" | "hash">,
  now: number,
): SharedLive | null {
  const path = livePath(pathname);
  if (!path) return null;
  const snapshot = readSnapshot(path.kind, path.at, decodeFragment(hash), now);
  return snapshot ? { snapshot, index: path.index } : null;
}

export function readSnapshot(kind: unknown, at: unknown, fields: unknown, now: number): Snapshot | null {
  if (
    !inRange(at, Date.UTC(2000, 0), Date.UTC(2100, 0) - 1) ||
    !Number.isInteger(at) ||
    at > now + (kind === "aurora" ? 120 : 5) * 60000
  )
    return null;
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) return null;
  const count = Object.keys(fields).length;
  if (kind === "solar") return count === 0 ? { kind, at } : null;
  const { lon, lat, id, name, source, scale, place, depthKm, magnitude, probability, peakKmh } =
    fields as Record<string, unknown>;
  if (!inRange(lon, -180, 180) || !inRange(lat, -90, 90)) return null;
  if (
    kind === "aurora" &&
    count === 3 &&
    inRange(probability, 1, 100) &&
    Number.isInteger(probability) &&
    Math.abs(lat) >= 45
  )
    return { kind, at, lon, lat, probability };
  if (!plain(id, 96) || !id) return null;
  if (
    kind === "storm" &&
    count === 6 &&
    plain(name, 120) &&
    (source === null || plain(source, 96)) &&
    (peakKmh === null || inRange(peakKmh, 0, 600))
  )
    return { kind, at, lon, lat, name, id, source, peakKmh };
  if (
    kind === "quake" &&
    count === 8 &&
    (source === "usgs" || source === "emsc") &&
    plain(place, 256) &&
    plain(scale, 24) &&
    inRange(magnitude, -5, 12) &&
    (depthKm === null || inRange(depthKm, -100, 1000))
  )
    return { kind, at, lon, lat, id, source, scale, place, magnitude, depthKm: depthKm ?? NaN };
  return null;
}
