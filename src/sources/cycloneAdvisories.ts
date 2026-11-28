import { timedFetch } from "./types";
import { num, parseUtc } from "./gdacs";

export interface CycloneFix {
  lon: number;
  lat: number;
  at: number | null;
  windKmh: number | null;
  pressureHpa: number | null;
}

const endpoint = "https://www.gdacs.org/gdacsapi/api";
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function advisoryTime(raw: unknown): number | null {
  if (typeof raw !== "string") return null;
  const parts = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4}) (\d{2}):(\d{2})$/.exec(raw.trim());
  if (!parts) return parseUtc(raw);
  const [, day, month, year, hour, minute] = parts;
  const index = months.indexOf(month!);
  if (index < 0) return null;
  return parseUtc(
    `${year}-${String(index + 1).padStart(2, "0")}-${day!.padStart(2, "0")}T${hour}:${minute}:00Z`,
  );
}

const nonEmpty = (value: unknown) => (typeof value === "string" && !value.trim() ? null : value);

export function parseCycloneAdvisories(payload: unknown): CycloneFix[] {
  const items = (payload as { channel?: { item?: unknown } } | null)?.channel?.item;
  if (!Array.isArray(items)) return [];
  const fixes = new Map<number, CycloneFix>();
  for (const item of items as (Record<string, unknown> | null)[]) {
    if (!item || String(item["actual"]).toLowerCase() !== "true") continue;
    const at = advisoryTime(item["advisory_datetime"]);
    const lon = num(nonEmpty(item["longitude"]));
    const lat = num(nonEmpty(item["latitude"]));
    if (at === null || lon === null || lat === null || Math.abs(lon) > 180 || Math.abs(lat) > 90) continue;
    const wind = num(item["wind_speed"]);
    const pressure = num(item["pressure"]);
    fixes.set(at, {
      at,
      lon,
      lat,
      windKmh: wind !== null && wind > 0 ? wind * 3.6 : null,
      pressureHpa: pressure !== null && pressure >= 800 && pressure <= 1100 ? pressure : null,
    });
  }
  return [...fixes.values()].sort((a, b) => a.at! - b.at!);
}

// A second attempt can resume at the timeline if the episode lookup already succeeded.
const timelines = new Map<string, string>();

export async function fetchCycloneAdvisories(
  id: string,
  episode: string,
  source: string | null,
  signal: AbortSignal,
): Promise<CycloneFix[]> {
  if (!/^\d+$/.test(id) || !/^\d+$/.test(episode)) return [];
  const cacheKey = [id, episode, source].join(":");
  let timeline = timelines.get(cacheKey);
  if (!timeline) {
    const details = await timedFetch(
      `${endpoint}/events/getepisodedata?eventtype=TC&eventid=${id}&episodeid=${episode}`,
      signal,
    );
    if (!details.ok) throw new Error("Cyclone advisory unavailable");
    const impacts = (await details.json())?.properties?.impacts as
      { source?: string; resource?: { timeline?: string } }[] | undefined;
    if (!Array.isArray(impacts)) return [];
    const link = impacts.find((row) => (!source || row?.source === source) && row?.resource?.timeline)
      ?.resource?.timeline;
    const match =
      typeof link === "string" &&
      /^https:\/\/www\.gdacs\.org\/gdacsapi\/api\/export\/gettimeline\?id=(\d+)$/i.exec(link);
    if (!match) return [];
    timeline = `${endpoint}/export/gettimeline?id=${match[1]}`;
    if (timelines.size >= 32) timelines.delete(timelines.keys().next().value!);
    timelines.set(cacheKey, timeline);
  }
  const response = await timedFetch(timeline, signal);
  if (!response.ok) {
    if (response.status === 404 || response.status === 410) timelines.delete(cacheKey);
    throw new Error("Cyclone track unavailable");
  }
  return parseCycloneAdvisories(await response.json());
}
