import { firstFloatProfile } from "../float/firstProfile";
import { savedCoastScan } from "./savedCoastScan";
import { rainCity } from "../observations/rainCoastRecord";
import { savedStormFix } from "../storm/stormFixes";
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
  if (savedCoastScan(visit)) return { ...rainCity, label: "San Francisco" };
  if (visit.id === pacificId) {
    const { position, atlantic } = readPacificPosition(visit.position.moment);
    if (position >= underwaterStart)
      return atlantic
        ? { lon: firstFloatProfile.lon, lat: firstFloatProfile.lat, label: "Argo 6901932" }
        : { lon: alohaStation.lon, lat: alohaStation.lat, label: alohaStation.name };
  }
  const storm = savedStormFix(visit);
  if (storm) return { lon: storm.fix.lon, lat: storm.fix.lat, label: storm.place };
  const record = savedPressure(visit);
  if (record) return { lon: record.station.lon, lat: record.station.lat, label: record.station.name };
}
