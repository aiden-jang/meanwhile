import { nightTrail } from "../../geo/nightTrail";
import { openingSky, skyBodies, type SkyCity } from "../../geo/tonight";
import type { SkyPosition } from "./skyMoment";

export function skyOpening(city: SkyCity, night: { start: number; end: number }, initial?: SkyPosition) {
  const base = { ...openingSky(city, night.start, night.end), nightStart: night.start };
  if (!initial || initial.at < night.start || initial.at > night.end) return base;
  const bodies = skyBodies(city, initial.at);
  return {
    ...base,
    at: initial.at,
    bodies,
    look: initial.look,
    ...(initial.target
      ? {
          targetName: initial.target,
          ...(initial.trail
            ? {
                nightTrail: {
                  points: nightTrail(city, initial.target, night.start, night.end),
                  following: !!initial.following,
                },
              }
            : {}),
        }
      : {}),
    ...(initial.reference ? { reference: initial.reference } : {}),
  };
}
