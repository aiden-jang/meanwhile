import type { Visit } from "./library";
import { alohaStation, pacificId, readPacificPosition, underwaterStart } from "../pacific/pacificMoment";
import { pressureAt, stations, timeIso } from "../tonga/tongaTimeline";

export function savedPressure(visit: Visit) {
  const moment = visit.position.moment;
  if (visit.id !== "tonga" || moment?.at === undefined) return;
  const station = stations.find(({ id }) => id === moment.choice);
  if (!station) return;
  const minute = Math.floor((moment.at - Date.parse(timeIso(0))) / 60_000);
  const reading = pressureAt(station, minute);
  if (reading !== null) return { station, minute, reading };
}

export function savedStationPoint(visit: Visit) {
  if (visit.id === pacificId && readPacificPosition(visit.position.moment).position >= underwaterStart)
    return { lon: alohaStation.lon, lat: alohaStation.lat, label: alohaStation.name };
  const record = savedPressure(visit);
  if (record) return { lon: record.station.lon, lat: record.station.lat, label: record.station.name };
}
