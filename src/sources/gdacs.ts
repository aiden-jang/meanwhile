/* The parts of GDACS every hazard layer needs, in one place. See ARCHITECTURE.md#srcsourcesgdacsts. */

const ENDPOINT = "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH";

function hasUsableGdacsList(payload: unknown): boolean {
  const features = featuresOf(payload);
  return features !== null && (features.length === 0 || features.some(eventOf));
}

/** Every alert level, which is the right default: a Green fire can be the biggest one burning. */
export function listUrl(type: string, levels = "Green;Orange;Red"): string {
  return `${ENDPOINT}?eventlist=${type}&alertlevel=${levels}`;
}

/** One feature, already checked: a real position and properties that exist. */
export interface Event {
  lon: number;
  lat: number;
  props: Record<string, unknown>;
}

interface Feature {
  geometry?: { coordinates?: unknown };
  properties?: Record<string, unknown>;
}

function featuresOf(payload: unknown): unknown[] | null {
  const features = (payload as { features?: unknown } | null)?.features;
  return Array.isArray(features) ? features : null;
}

function eventOf(raw: unknown): Event | null {
  const feature = raw as Feature | null;
  const props = feature?.properties;
  const coords = feature?.geometry?.coordinates;
  if (!props || typeof props !== "object" || Array.isArray(props) || !Array.isArray(coords)) return null;
  const [lon, lat] = coords as [unknown, unknown];
  if (typeof lon !== "number" || typeof lat !== "number") return null;
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90)
    return null;
  return { lon, lat, props };
}

/**
 * A GDACS timestamp, which arrives without a zone and is UTC. `Date.parse` reads "2026-08-11T21:25:00" as
 * local time, which moves every one of these by the viewer's offset.
 */
export function parseUtc(value: unknown): number | null {
  if (typeof value !== "string" || value === "") return null;
  const stamp = Date.parse(/(Z|[+-]\d\d:?\d\d)$/.test(value) ? value : `${value}Z`);
  return Number.isFinite(stamp) ? stamp : null;
}

/** A number, or null. GDACS writes severity as a number and occasionally as a string of one. */
export function num(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

/** The usable features of a payload, positions parsed. A feature with no readable coordinates is dropped
 * rather than placed at 0,0, which is in the Gulf of Guinea. */
export function events(payload: unknown): Event[] {
  const out: Event[] = [];
  for (const raw of featuresOf(payload) ?? []) {
    const event = eventOf(raw);
    if (event) out.push(event);
  }
  return out;
}

/**
 * Which agency reported it: `JTWC` for a Pacific typhoon, and so on. GDACS carries this on every event and
 * it was being dropped, while earthquakes have carried their provenance from the beginning. See
 * ARCHITECTURE.md#srcsourcesgdacsts.
 */
export function reportedBy(props: Record<string, unknown>): string | null {
  const raw = props["source"];
  if (typeof raw !== "string") return null;
  const name = raw.trim();
  return name === "" ? null : name;
}

export function isCurrent(props: Record<string, unknown>): boolean {
  return String(props["iscurrent"]).toLowerCase() === "true";
}

/** One fetch, one type, failing to an empty list rather than into the app. See ARCHITECTURE.md#srcsourcesgdacsts. */
export async function fetchList<T>(
  url: string,
  parse: (payload: unknown) => T[],
  get: (url: string) => Promise<Response>,
  onAnswer?: (ok: boolean) => void,
): Promise<T[]> {
  try {
    const res = await get(url);
    if (!res.ok) {
      onAnswer?.(false);
      return [];
    }
    const payload = await res.json();
    if (!hasUsableGdacsList(payload)) throw new Error("Unexpected GDACS event list");
    const rows = parse(payload);
    onAnswer?.(true);
    return rows;
  } catch {
    onAnswer?.(false);
    return [];
  }
}
