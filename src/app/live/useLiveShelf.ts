import { reportAnalytics } from "../../../analytics/browser";
import { readKept, keptPath, type Kept } from "./paths/kept";
import { useEffect, useState } from "react";
import { PREFIX, store, stored } from "../stored";
import { dayUrl, readDayLink } from "./dayLink";
import { liveUrl, readLiveLink } from "./snapshot";
import type { OpeningEntry } from "./useOpening";

const origin = "https://meanwhile.aidenjang.com";
const key = "live-shelf-v1";
const limit = 40;
type Item = { path: string; entry: OpeningEntry | Kept };
let temporary: Item[] | null = null;

export function shelfPath(entry: OpeningEntry) {
  const url = new URL("stories" in entry ? dayUrl(entry, origin) : liveUrl(entry, origin));
  if ("snapshot" in entry) {
    const canonical = readLiveLink(url, Date.now());
    if (canonical) return new URL(liveUrl(canonical, origin)).href.slice(origin.length);
  }
  return url.pathname + url.hash;
}

function parse(path: unknown, now: number): Item | null {
  if (typeof path !== "string" || !path.startsWith("/share/") || path.length > 2200) return null;
  const url = new URL(path, origin);
  const kept = readKept(url, now);
  if (kept) return { path: keptPath(kept), entry: kept };
  const entry = readDayLink(url, now) ?? readLiveLink(url, now);
  return entry ? { path: shelfPath(entry), entry } : null;
}

export function readShelf(raw: string | null, now: number) {
  const items = new Map<string, Item>();
  try {
    const paths: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(paths))
      for (const path of paths.slice(0, limit)) {
        const item = parse(path, now);
        if (item) items.set(item.path, item);
      }
  } catch {
    return [];
  }
  return [...items.values()];
}

const read = () => temporary ?? readShelf(stored(key), Date.now());

export function useLiveShelf() {
  const [items, setItems] = useState(read);
  const [removed, setRemoved] = useState<{ item: Item; index: number } | null>(null);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (!e.key || e.key === PREFIX + key) setItems(read());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  async function change(path: string, remove = false, index = 0, restoring = false) {
    function apply() {
      const before = read();
      const found = before.findIndex((item) => item.path === path);
      if ((remove && found < 0) || (!remove && found >= 0)) {
        setItems(before);
        setRemoved(null);
        return;
      }
      const next = before.slice();
      if (remove) {
        const [item] = next.splice(found, 1);
        setRemoved({ item: item!, index: found });
      } else {
        const item = parse(path, Date.now());
        if (!item) return setNotice("This reading could not be saved.");
        if (next.length >= limit) return setNotice("Saved is full. Remove an item to make room.");
        next.splice(index, 0, item);
        setRemoved(null);
      }
      temporary = store(key, JSON.stringify(next.map((item) => item.path))) ? null : next;
      if (!temporary && !remove && !restoring) reportAnalytics({ name: "view_saved" });
      setItems(next);
      setNotice(temporary ? "Changes last only for this visit. Browser storage is unavailable." : "");
    }
    if (!navigator.locks) return apply();
    try {
      await navigator.locks.request(PREFIX + key, apply);
    } catch (error) {
      if (error instanceof DOMException && error.name === "SecurityError") apply();
      else throw error;
    }
  }
  return {
    items,
    notice,
    save: (path: string) => change(path),
    remove: (path: string) => change(path, true),
    undo: removed ? () => change(removed.item.path, false, removed.index, true) : null,
  };
}
export type LiveShelf = ReturnType<typeof useLiveShelf>;
