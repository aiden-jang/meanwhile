import track from "./katrina-fixes.json";
import type { Visit } from "../visitor/library";

export const FIXES = track.map((fix) => ({ ...fix, time: Date.parse(fix.at) }));
export const PEAK = FIXES.reduce((peak, fix) => (fix.wind > peak.wind ? fix : peak));

export function savedStormFix(visit: Visit) {
  const moment = visit.position.moment;
  if (visit.id !== "katrina" || moment?.chapter !== "compare") return;
  const index = FIXES.findIndex((fix) => fix.time === moment.at);
  const fix = FIXES[index];
  if (!fix) return;
  const place = fix.landfall ? "Buras landfall" : fix === PEAK ? "Offshore peak" : "Gulf of Mexico";
  return { fix, index, place };
}
