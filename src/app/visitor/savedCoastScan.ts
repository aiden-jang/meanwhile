import { rainArchiveId, rainArchiveTimes, rainRange, scanClock } from "../observations/rainCoastRecord";
import type { Visit } from "./library";

export function savedCoastScan(visit: Visit) {
  const moment = visit.position.moment;
  if (visit.id !== "rain" || moment?.choice !== rainArchiveId || moment.at === undefined) return;
  const index = rainArchiveTimes.indexOf(moment.at);
  if (index < 0) return;
  return { at: moment.at, index, time: scanClock(moment.at) + " UTC", reading: rainRange(index) };
}
