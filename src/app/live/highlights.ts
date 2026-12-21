import type { Cyclone } from "../../sources/cyclones";
import type { OvalPoint } from "../../sources/auroraRoute";
import { wrapLon } from "../permalink";
import type { LiveMoment } from "./moment";
import type { Snapshot } from "./snapshot";

export function stormHighlight(storms: readonly Cyclone[], now: number): Snapshot | null {
  let newest: Cyclone | undefined;
  for (const storm of storms) {
    const at = storm.endedAt;
    if (
      storm.ended ||
      storm.recordedOnly ||
      !storm.id ||
      !at ||
      at > now ||
      now - at > 86400000 ||
      (storm.startedAt !== null && storm.startedAt > at)
    )
      continue;
    if (!newest || at > (newest.endedAt ?? 0)) newest = storm;
  }
  if (!newest?.endedAt) return null;
  const { id, name, lon, lat, peakKmh, source, endedAt: at } = newest;
  return { kind: "storm", id, name, lon, lat, peakKmh, source, at };
}

export function auroraHighlight(at: number | undefined, focus: OvalPoint | undefined): Snapshot | null {
  if (!at || !focus || focus.probability < 1) return null;
  return { kind: "aurora", at, lon: wrapLon(focus.lon), lat: focus.lat, probability: focus.probability };
}

export function featuredMoment(choices: LiveMoment[], now: number) {
  const candidates = choices.filter(
    ({ snapshot }) => snapshot.kind !== "solar" && (snapshot.kind !== "aurora" || snapshot.probability >= 50),
  );
  if (!candidates.length) return choices[0] ?? null;
  return candidates[Math.floor(now / 3600000) % candidates.length]!;
}
