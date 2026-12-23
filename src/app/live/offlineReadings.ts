import { store, stored } from "../stored";
import type { OpeningEntry } from "./useOpening";
import { editionDate, snapshotMoment, utc } from "./moment";
import { storyById } from "../storyIndex";
import type { Visit } from "../visitor/library";
import { savedVisitKey } from "../visitor/library";
import { visitNote } from "../visitor/VisitShelf";
import type { HazardReport } from "../visitor/hazardReport";

export type Download = { id: string; title: string; source: string; body: string };
const downloadKey = "readings-offline-v1";
const date = (at: number) => editionDate(at) + " · " + utc(at);
export function savedReading(id: string, entry: OpeningEntry): Download {
  if ("stories" in entry)
    return {
      id,
      title: "Earth today",
      source: "Recap · " + date(entry.at),
      body: entry.stories.map((s) => [s.row, s.source + " · " + date(s.at), s.body].join("\n")).join("\n\n"),
    };
  const point = snapshotMoment(entry.snapshot).stops[entry.index]!;
  return {
    id,
    title: point.name,
    source: point.source + " · " + date(entry.snapshot.at),
    body: point.description + "\n" + point.note,
  };
}
export function storyReading(v: Visit): Download {
  const story = storyById(v.id);
  const at =
    v.observation?.at ??
    v.position.river?.at ??
    v.position.solar?.at ??
    v.position.sky?.at ??
    v.position.moment?.at ??
    v.position.radar?.at;
  const source =
    v.id === "float" ? "Argo" : (v.position.solar?.source ?? story?.location ?? "Meanwhile story");
  return {
    id: "story:" + savedVisitKey(v),
    title: story?.title ?? v.id,
    source: source + " · " + (at ? date(at) : "Visited " + date(v.seen)),
    body: [story?.summary, visitNote(v)].filter(Boolean).join("\n"),
  };
}
export function hazardReading(r: HazardReport): Download {
  return {
    id: "report:" + r.key,
    title: r.title,
    source: r.source + " · " + (r.at ? date(r.at) : "Report time unavailable"),
    body: r.value + "\n" + r.detail,
  };
}
function validDownload(item: unknown): item is Download {
  if (!item || typeof item !== "object") return false;
  const { id, title, source, body } = item as Download;
  return (
    [id, title, source, body].every((s) => typeof s === "string" && s.length <= 8000) &&
    !!id.trim() &&
    !!title.trim()
  );
}

export function readDownloads(raw: string | null): Download[] {
  try {
    const items: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(items)) return [];
    const seen = new Set<string>();
    return items
      .slice(0, 80)
      .filter(validDownload)
      .filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
  } catch {
    return [];
  }
}

async function readerPage(response: Response | undefined) {
  return (
    response?.ok &&
    !response.redirected &&
    /^text\/html(?:;|$)/i.test(response.headers.get("content-type") ?? "") &&
    (await response.clone().text()).includes("<title>Saved offline · meanwhile.</title>")
  );
}

export const downloads = () => readDownloads(stored(downloadKey));
async function reader() {
  if (!navigator.serviceWorker) throw Error("Offline access is unavailable in this browser.");
  const reg = await navigator.serviceWorker.register("/reader.js", { scope: "/" });
  const worker = reg.installing ?? reg.waiting ?? reg.active;
  if (!worker) throw Error();
  await new Promise<void>((resolve, reject) => {
    const check = () => {
      if (worker.state !== "activated" && worker.state !== "redundant" && !reg.active) return;
      worker.removeEventListener("statechange", check);
      if (worker.state === "activated" || reg.active) resolve();
      else reject(Error());
    };
    worker.addEventListener("statechange", check);
    check();
  });
  const cache = await caches.open("meanwhile-reader-v1");
  if (await readerPage(await cache.match("/offline/"))) return;
  const response = await fetch("/offline/", { cache: "reload" });
  if (!(await readerPage(response))) throw Error();
  await cache.put("/offline/", response);
}
export async function updateDownload(item: Download, remove: boolean) {
  if (!remove) {
    if (!validDownload(item)) throw Error("Storage unavailable for this reading.");
    await reader();
  }
  function write() {
    const next = downloads().filter((d) => d.id !== item.id);
    if (!remove) {
      if (next.length >= 80) throw Error("Downloads are full. Remove a copy first.");
      next.unshift(item);
    }
    if (!store(downloadKey, JSON.stringify(next))) throw Error("Storage unavailable. Free space and retry.");
    return next;
  }
  return navigator.locks ? navigator.locks.request(downloadKey, write) : write();
}
