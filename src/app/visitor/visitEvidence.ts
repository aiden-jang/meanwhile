import { savedCoastScan } from "./savedCoastScan";
import { keptFlashStep, BIN, DURATION } from "../megaflash/flashMoment";
import { FIXES, savedStormFix } from "../storm/stormFixes";
import { alohaReading, formatReading, source as alohaSource } from "../pacific/aloha";
import { castAt, pacificId, readPacificPosition, underwaterStart } from "../pacific/pacificMoment";
import { discharge, gaugeUrl, riverGauge } from "../observations/riverGauges";
import { lunarTraverses } from "../../sources/moonfall/traverses";
import type { Visit } from "./library";
import { earthStories, isHorizonStory } from "../earth-stories/catalogue";
import { horizonPlace } from "../discovery/places";
import { sunElevation } from "../../geo/sun";
import { searchStories } from "../storyIndex";
import { layerTime, storyObservationTime } from "../layerTime";
import tonga from "../tonga/tonga.json";
import { skyCities } from "../tonight/cities";
import { skyBodies } from "../../geo/tonight";
import { globalRadarName, radarRegions, isGlobalRadar } from "../radar/radarCamera";

export interface VisitEvidence {
  title: string;
  place: string;
  time: string;
  kind: string;
  reading: string;
  detail: string;
  source: string;
  url: string;
  trace?: {
    values: number[];
    selected: number;
    times?: number[];
    label?: string;
    unit: string;
    start: string;
    end: string;
  };
}

export function visitEvidence(visit: Visit): VisitEvidence {
  const title = searchStories.find(({ id }) => id === visit.id)?.title ?? visit.id;
  const base = {
    title,
    place: "Saved view",
    time: "Latest available on reopening",
    kind: "View",
    reading: "A place to return to",
    detail: "Playback settings kept on this device.",
    source: "meanwhile.",
    url: "https://meanwhile.aidenjang.com/",
  };
  const coast = savedCoastScan(visit);
  if (coast)
    return {
      ...base,
      place: "San Francisco",
      time: layerTime(coast.at),
      kind: "Archived satellite scan",
      reading: coast.reading,
      detail: "Estimated mean precipitation during the following half hour.",
      source: "NASA GPM IMERG",
      url: "https://gpm.nasa.gov/data/visualization/worldview",
    };
  const flash = keptFlashStep(visit.position.moment);
  if (flash !== undefined) {
    return {
      ...base,
      title: "Megaflash",
      kind: "Optical trace",
      place: "Southern Plains, United States",
      reading: `${((flash * BIN) / 1000).toFixed(2)}–${(Math.min(DURATION, (flash + 1) * BIN) / 1000).toFixed(2)} s`,
      time: "22 October 2017 · 08:56 UTC",
      detail: "Time after first light. Approximate windows digitized from the published GOES-16 trace.",
      source: "Peterson et al. · GOES-16",
      url: "https://doi.org/10.1175/BAMS-D-25-0037.1",
    };
  }
  if (visit.observation && visit.position.float) {
    const o = visit.observation;
    const [, wmo, cycle] = visit.position.float.profile.split("/");
    return {
      ...base,
      kind: "Measured profile",
      place: `Argo ${wmo} · cycle ${cycle}`,
      time: layerTime(o.at),
      reading: `${o.temperature.toFixed(2)} °C`,
      detail: `${Math.round(o.depth).toLocaleString()} m · ${o.salinity.toFixed(3)} salinity. Depth estimated from pressure.`,
      source: "Argo / Marine Institute",
      url: "https://doi.org/10.17882/42182",
    };
  }
  const river = visit.position.river;
  const gauge = river && riverGauge(river.gauge);
  if (river && gauge) {
    return {
      ...base,
      kind: "Measured river discharge",
      place: gauge.label,
      time: layerTime(river.at),
      reading: discharge(river.value),
      detail: "Provisional discharge at the selected gauge.",
      source: "USGS Water Data",
      url: gaugeUrl(gauge.id),
    };
  }
  const moment = visit.position.moment;
  if (isHorizonStory(visit.id) && moment?.at !== undefined) {
    const { lon, lat, label } = horizonPlace(visit.id, moment.choice);
    const { source, url, note } = earthStories[visit.id];
    return {
      title,
      kind: "Calculated sky",
      place: label,
      time: layerTime(moment.at),
      reading:
        visit.id === "midnight"
          ? `Solar elevation ${sunElevation(lon, lat, moment.at).toFixed(1)}°`
          : lat > 0
            ? "North celestial pole"
            : "South celestial pole",
      detail: note,
      source,
      url,
    };
  }
  if (visit.id === pacificId && moment) {
    const { position, atlantic } = readPacificPosition(moment);
    if (atlantic)
      return {
        ...base,
        place: "North Atlantic",
        kind: "Argo temperature profile",
        time: "2026-10-20",
        reading: "Float 6901932 · Cycle 268",
        detail: "Reopen the saved depth to compare it with Station ALOHA.",
        source: "Argo / Marine Institute",
        url: "https://doi.org/10.17882/42182",
      };
    if (position >= underwaterStart) {
      const { depth, reading } = alohaReading(position);
      return {
        ...base,
        kind: "Measured temperature",
        place: "Station ALOHA · North Pacific",
        time: new Date(castAt).toISOString().slice(0, 10),
        reading: `${reading[1].toFixed(2)} °C`,
        detail: `${depth} m estimated depth · ${formatReading.format(reading[0])} dbar measured pressure.`,
        source: "University of Hawaiʻi · Hawaii Ocean Time-series",
        url: alohaSource,
      };
    }
  }
  if (visit.id === "tonga" && moment?.at !== undefined) {
    const station = tonga.stations.find(({ id }) => id === moment.choice);
    const minute = Math.floor((moment.at - Date.parse(`${tonga.date}T00:00:00Z`)) / 60_000);
    const index = station ? minute - station.start : -1;
    const raw = station?.values[index];
    if (station && raw != null) {
      const values = station.values.map((v) => (v * 33.8638867) / 1000);
      const time = (m: number) => layerTime(Date.parse(`${tonga.date}T00:00:00Z`) + m * 60_000);
      return {
        ...base,
        kind: "Measured station pressure",
        place: station.name,
        time: time(minute),
        reading: `${values[index]!.toFixed(2)} hPa`,
        detail:
          "One-minute station reading. The expanding wave is an illustration; this pressure is measured.",
        source: "ASOS / Iowa Environmental Mesonet",
        url: "https://mesonet.agron.iastate.edu/request/asos/1min.phtml",
        trace: {
          values,
          selected: index,
          unit: "hPa",
          start: time(station.start),
          end: time(station.start + values.length - 1),
        },
      };
    }
    return {
      ...base,
      time: layerTime(moment.at),
      place: station?.name ?? "Hunga Tonga–Hunga Haʻapai",
      detail: "No station reading at this saved time. Reopen the journey to inspect the available record.",
    };
  }
  const storm = savedStormFix(visit);
  if (storm) {
    const { fix, index, place } = storm;
    return {
      ...base,
      place: `Hurricane Katrina · ${place}`,
      kind: "NOAA best track",
      reading: `${fix.wind} kt · ${fix.pressure} hPa`,
      time: layerTime(fix.time),
      detail: `Maximum sustained wind and central pressure at fix ${index + 1} of ${FIXES.length}.`,
      source: "NOAA National Hurricane Center",
      url: "https://www.nhc.noaa.gov/data/tcr/AL122005_Katrina.pdf",
      trace: {
        label: "Maximum sustained wind",
        unit: "kt",
        values: FIXES.map((point) => point.wind),
        times: FIXES.map((point) => point.time),
        selected: index,
        start: layerTime(FIXES[0]!.time),
        end: layerTime(FIXES.at(-1)!.time),
      },
    };
  }
  if (visit.id === "aral" && moment?.at !== undefined) {
    const year = storyObservationTime(visit.id, moment.at);
    return {
      ...base,
      place: "Aral Sea",
      time: year,
      kind: "Annual water classification",
      reading: "Observed water extent",
      detail: "Seasonal and permanent water against the 1984–1986 observed shoreline.",
      source: earthStories.aral.source,
      url: earthStories.aral.url,
    };
  }
  const solar = visit.position.solar;
  if (solar)
    return {
      ...base,
      kind: "Spacecraft observation",
      time: layerTime(solar.at),
      place: "Solar wind upstream of Earth",
      reading: `${solar.value} km/s`,
      detail: solar.density === null ? "Proton speed" : `Proton speed · ${solar.density} p/cm³`,
      source: `NOAA · ${solar.source}`,
      url: "https://www.swpc.noaa.gov/products/solar-wind",
    };
  const sky = visit.position.sky;
  if (sky && !sky.lunar) {
    const city = skyCities.find(({ name }) => name === sky.city);
    const body = city
      ? skyBodies(city, sky.at).find(({ name }) => name === (sky.target ?? "Moon"))
      : undefined;
    return {
      ...base,
      kind: "Calculated sky",
      place: sky.city,
      time: layerTime(sky.at),
      reading: body ? `${body.name} ${body.altitude.toFixed(1)}°` : "Saved sky direction",
      detail: body
        ? `${Math.round(body.azimuth) % 360}° bearing · ${body.altitude < 0 ? "below" : "above"} the horizon${body.lit === null ? "" : ` · ${body.lit}% illuminated`}. Calculated sky position.`
        : "The city, time and viewing direction are kept.",
      source: "meanwhile. · lunar model",
      url: "https://github.com/aiden-jang/meanwhile/blob/main/src/geo/moon.ts",
    };
  }
  const radar = visit.position.radar;
  if (radar) {
    const global = isGlobalRadar(radar.region);
    return {
      ...base,
      kind: "Saved scan time",
      place: global
        ? globalRadarName(radar.region)
        : (radarRegions.find(({ id }) => id === radar.region)?.name ?? "United States"),
      time: radar.at === undefined ? "Latest available on reopening" : layerTime(radar.at),
      reading: "Storm Radar",
      detail:
        "The scan time and coverage are kept, not the radar image. Expired scans reopen the nearest available scan.",
      source: global ? "RainViewer" : "NOAA / National Weather Service",
      url: global ? "https://www.rainviewer.com/" : "https://radar.weather.gov/",
    };
  }
  return {
    ...base,
    ...(moment?.at !== undefined ? { time: layerTime(moment.at) } : {}),
    ...(sky?.lunar
      ? {
          place: "Apollo 17",
          time: "December 1972",
          kind: "Mapped rover route",
          reading:
            lunarTraverses[sky.lunar.eva]?.stations[sky.lunar.station ?? -1] ??
            `Traverse ${sky.lunar.eva + 1}`,
          source: "Haase et al. · Apollo 17 traverse reconstruction",
          url: "https://doi.org/10.1029/2018EA000408",
          detail: `${Math.round(sky.lunar.meters).toLocaleString()} m along the recorded rover route.`,
        }
      : {}),
  };
}
