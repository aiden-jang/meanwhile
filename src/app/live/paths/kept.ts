import { pairPath, readPair, readWeek, weekPath, type Pair, type Week } from "./links";
import { decodeFragment, encodeFragment } from "../snapshot";
import { day } from "../replayWindow";

export type HistoryView = {
  at: number;
  split: number | null;
  reference: number;
  focus?: { site: string; lon: number; lat: number };
};
export type Kept =
  { page: "pair"; pair: Pair } | { page: "week"; week: Week } | { page: "archive"; history: HistoryView };
export function keptPath(view: Kept) {
  if (view.page === "pair") return pairPath(view.pair);
  if (view.page === "week") return weekPath(view.week);
  const { at, split, reference, focus } = view.history;
  return (
    "/share/history/" +
    at +
    "/" +
    (split ?? "off") +
    "/" +
    reference +
    "/" +
    (focus ? "#" + encodeFragment([focus.site, focus.lon, focus.lat]) : "")
  );
}
export function readKept(url: URL, now: number): Kept | null {
  const pair = readPair(url.pathname);
  if (pair) return { page: "pair", pair };
  const week = readWeek(url.pathname, url.hash, now);
  if (week) return { page: "week", week };
  const m = /^\/share\/history\/(-?\d{1,13})\/(off|\d{1,3})\/(\d{1,13})\/$/.exec(url.pathname);
  if (!m) return null;
  const at = Number(m[1]),
    split = m[2] === "off" ? null : Number(m[2]),
    reference = Number(m[3]);
  if (
    at < Date.UTC(1900, 0) ||
    at >= Math.floor(now / day) * day ||
    at % 60000 ||
    reference % 60000 ||
    reference > now ||
    (split !== null && (split > 100 || reference < at)) ||
    (split === null && reference !== 0)
  )
    return null;
  const history: HistoryView = { at, split, reference };
  if (url.hash) {
    const focus = decodeFragment(url.hash);
    if (split === null || !Array.isArray(focus) || focus.length !== 3) return null;
    const [site, lon, lat] = focus;
    if (
      typeof site !== "string" ||
      !site.trim() ||
      site.length > 240 ||
      !Number.isFinite(lon) ||
      Math.abs(lon) > 180 ||
      !Number.isFinite(lat) ||
      Math.abs(lat) > 90
    )
      return null;
    history.focus = { site, lon, lat };
  }
  return { page: "archive", history };
}
