import { slug } from "../../../city/slug";
import type { HistoryView } from "./kept";
import { skyCities } from "../../tonight/cities";
import { decodeFragment, encodeFragment, readSnapshot, type Snapshot } from "../snapshot";

export type Pair = { first: string; second: string; at: number };
export type Quake = Extract<Snapshot, { kind: "quake" }>;
export type Week = { end: number; quake: Quake | null; coverage: string; stop: number };
export type Route =
  | { page: "pair"; pair?: Pair; city?: string }
  | { page: "week"; week?: Week }
  | { page: "archive"; history?: HistoryView }
  | { page: "motion" }
  | { page: "tonight"; city?: string; pair?: Pair };
export const byName = (name: string) => skyCities.find((c) => c.name === name)!;
export const tonightPath = (city: string) => "/share/tonight/" + slug(city) + "/";
export const pairPath = ({ first, second, at }: Pair) => `/share/pair/${slug(first)}/${slug(second)}/${at}/`;
export function readPair(path: string): Pair | null {
  const m = /^\/share\/pair\/([a-z-]{1,24})\/([a-z-]{1,24})\/(\d{13})\/?$/.exec(path);
  if (!m || m[1] === m[2]) return null;
  const [first, second] = m.slice(1, 3).map((s) => skyCities.find((c) => slug(c.name) === s)?.name);
  const at = Number(m[3]);
  return first && second && at < Date.UTC(2100, 0) && at % 60000 === 0 ? { first, second, at } : null;
}
export const weekPath = ({ end, stop, coverage, quake }: Week) =>
  `/share/week/${new Date(end).toISOString().slice(0, 10)}/${stop}/#${encodeFragment([coverage, quake])}`;
export function weekInfo(path: string) {
  const m = /^\/share\/week\/(20\d\d-\d\d-\d\d)\/([0-2])\/?$/.exec(path);
  if (!m) return null;
  const end = Date.parse(m[1]);
  return Number.isFinite(end) && new Date(end).toISOString().startsWith(m[1])
    ? { end, stop: Number(m[2]) }
    : null;
}
export function readWeek(path: string, hash: string, now: number): Week | null {
  const info = weekInfo(path),
    data = decodeFragment(hash);
  if (!info || info.end > now || !Array.isArray(data) || data.length !== 2) return null;
  const [coverage, raw] = data;
  if (typeof coverage !== "string" || !/^([+?!]){2}$/.test(coverage)) return null;
  if (raw === null) return { ...info, coverage, quake: null };
  if (typeof raw !== "object") return null;
  const { at, kind, ...rest } = raw;
  const quake = readSnapshot(kind, at, rest, now);
  if (
    quake?.kind !== "quake" ||
    quake.at >= info.end ||
    quake.at < info.end - 7 * 86400000 ||
    quake.magnitude < 5 ||
    coverage[quake.source === "usgs" ? 0 : 1] === "?"
  )
    return null;
  return { ...info, coverage, quake };
}
export function readRoute({ pathname, hash }: Pick<URL, "pathname" | "hash">, now: number): Route | null {
  const tonight = /^\/share\/tonight\/([a-z-]{1,24})\/?$/.exec(pathname);
  const city = tonight && skyCities.find((c) => slug(c.name) === tonight[1]);
  if (city) return { page: "tonight", city: city.name };
  const pair = readPair(pathname);
  if (pair) return { page: "pair", pair };
  const week = readWeek(pathname, hash, now);
  return week ? { page: "week", week } : null;
}
