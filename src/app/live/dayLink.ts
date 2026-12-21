import { skyCities } from "../tonight/cities";
import { eligible, restoreEdition, type Edition, type DayInput } from "./edition";
import { dayPath } from "./dayPath";
import { decodeFragment, encodeFragment, readSnapshot } from "./snapshot";

export function dayUrl(edition: Edition, origin: string) {
  const { at, stories } = edition;
  const url = new URL(`/share/day/${new Date(at).toISOString().slice(0, 10)}/`, origin);
  url.hash = encodeFragment([
    at,
    ...stories.map(({ input }) =>
      Object.fromEntries(Object.entries(input).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))),
    ),
  ]);
  return url.href;
}

function readInput(value: unknown, at: number): DayInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { kind, at: time, ...fields } = value as Record<string, unknown>;
  if (kind === "noon" || kind === "sunrise" || kind === "sunset") {
    const city = skyCities.find((c) => c.name === fields["city"]);
    // Polar cities can have a solar noon with no sunrise or sunset.
    if (!city || Object.keys(value).length !== 2 || (kind !== "noon" && Math.abs(city.lat) > 65)) return null;
    return { kind, city: city.name };
  }
  const snapshot = readSnapshot(kind, time, fields, at);
  return snapshot && snapshot.kind !== "solar" && eligible(snapshot, at) ? snapshot : null;
}

export function readDayLink({ pathname, hash }: Pick<URL, "pathname" | "hash">, now: number): Edition | null {
  const date = dayPath(pathname);
  const data = decodeFragment(hash);
  if (!date || !Array.isArray(data) || data.length !== 4) return null;
  const [at, ...raw] = data;
  const start = Date.parse(date);
  if (!Number.isSafeInteger(at) || at < start || at >= start + 86400000 || at > now + 300000) return null;
  const inputs: DayInput[] = [];
  for (const item of raw) {
    const input = readInput(item, at);
    if (
      !input ||
      inputs.some((v) => v.kind === input.kind || ("city" in v && "city" in input && v.city === input.city))
    )
      return null;
    inputs.push(input);
  }
  if (!inputs.some((i) => "city" in i)) return null;
  return restoreEdition(at, inputs);
}
