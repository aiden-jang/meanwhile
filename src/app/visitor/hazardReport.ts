import type { Quake, Reading } from "../../data/types";
import type { CycloneFix } from "../../sources/cycloneAdvisories";
import type { MarkSubject } from "../MarkCard";
import { place, SOURCE_NAMES } from "../format";
import { reportDate, reportedArea } from "../field/reportFormat";
import { layerTime } from "../layerTime";

export const hazardNames = {
  quake: "Earthquake",
  cyclone: "Cyclone",
  fire: "Wildfire",
  flood: "Flood",
  volcano: "Volcano",
} as const;

export interface HazardReport {
  key: string;
  kind: keyof typeof hazardNames;
  title: string;
  source: string;
  at: number | null;
  timeLabel?: string;
  lon: number;
  lat: number;
  value: string;
  detail: string;
}

function originTime(at: number) {
  return `${reportDate.format(at)}, ${new Date(at).toISOString().slice(11, 19)} UTC`;
}

export function reportTime(report: HazardReport): string {
  if (report.at === null) return "Report time unavailable";
  if (report.kind === "quake") return originTime(report.at);
  const time = layerTime(report.at);
  return report.timeLabel ? `${report.timeLabel} · ${time}` : time;
}

const km = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

function quakeValue(reading: Reading) {
  if (!Number.isFinite(reading.magnitude)) return "Magnitude unavailable";
  const magnitude = reading.magnitude.toFixed(1);
  return reading.scale && reading.scale !== "unknown"
    ? `${reading.scale} ${magnitude}`
    : `M ${magnitude} (scale unavailable)`;
}

function quakeDepth({ depthKm }: Reading) {
  if (!Number.isFinite(depthKm)) return "Depth unavailable";
  return depthKm < 0 ? `Depth ${km.format(depthKm)} km` : `${km.format(depthKm)} km deep`;
}

export function reportForQuake({ primary, readings }: Quake): HazardReport {
  const title = place(primary.place).trim() || "Unnamed epicentre";
  const other = readings.find((reading) => reading.source !== primary.source);
  const agency = SOURCE_NAMES[primary.source];
  const detail = [quakeDepth(primary)];
  if (other) {
    const location = place(other.place).trim();
    detail.push(
      SOURCE_NAMES[other.source] + " " + quakeValue(other),
      quakeDepth(other),
      originTime(other.time),
    );
    if (location && location !== title) detail.push(location);
  }
  return {
    // The store's arrival-order key is local to a single feed session.
    key: `quake:${primary.source}:${primary.id}`,
    kind: "quake",
    title: primary.kind === "earthquake" ? title : `${title} · ${primary.kind}`,
    source: other ? `${agency} + ${SOURCE_NAMES[other.source]}` : agency,
    at: primary.time,
    lon: primary.lon,
    lat: primary.lat,
    value: other ? `${agency} ${quakeValue(primary)}` : quakeValue(primary),
    detail: detail.join(" · "),
  };
}

export function reportForMark(found: MarkSubject, archived = false, point?: CycloneFix): HazardReport {
  const { subject, kind } = found;
  const provider = archived ? "NASA EONET" : "GDACS";
  const source =
    subject.source && subject.source.toUpperCase() !== provider
      ? `${subject.source} via ${provider}`
      : provider;
  const start = "startedAt" in subject ? subject.startedAt : null;
  const at = subject.endedAt ?? start;
  const first = archived ? "First observation that day" : "First report";
  const last = archived ? "Record closed" : "Latest report";
  const report = {
    key: `${kind}:${archived ? "eonet" : "gdacs"}:${subject.id}`,
    kind,
    title: ("name" in subject ? subject.name : subject.country) || hazardNames[kind],
    source,
    at,
    timeLabel: subject.endedAt === null ? first : last,
    lon: subject.lon,
    lat: subject.lat,
  };
  if (found.kind === "volcano") {
    return {
      ...report,
      timeLabel: archived ? last : "Episode recorded",
      value: found.subject.country || "Eruption episode",
      detail: "Current status unknown",
    };
  }
  if (found.kind === "cyclone") {
    const { peakKmh } = found.subject;
    const peak = peakKmh === null ? "Peak wind unavailable" : `Peak wind ${Math.round(peakKmh)} km/h`;
    if (point) {
      const measures = [];
      if (point.windKmh !== null) measures.push(`Wind ${Math.round(point.windKmh)} km/h`);
      if (point.pressureHpa !== null) measures.push(`${Math.round(point.pressureHpa)} hPa`);
      return {
        ...report,
        key: `${report.key}:fix:${point.at ?? `${point.lon},${point.lat}`}`,
        lon: point.lon,
        lat: point.lat,
        at: point.at,
        timeLabel: "Reported position",
        value: measures.length ? measures.join(" · ") : peak,
        detail: measures.length ? peak : "Wind and pressure unavailable at this position",
      };
    }
    return {
      ...report,
      value: peak,
      detail: start === null || start === at ? "" : `${first} · ${layerTime(start)}`,
    };
  }
  const { eventName, country } = found.subject;
  const title = eventName || report.title;
  const detail = [
    country && !title.toLowerCase().includes(country.toLowerCase()) ? country : "",
    start !== null && start !== at ? `${first} · ${layerTime(start)}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  if (found.kind === "fire") {
    const { hectares } = found.subject;
    return {
      ...report,
      title,
      timeLabel: !archived && subject.endedAt !== null ? "Latest detection" : report.timeLabel,
      value: hectares === null ? "Burned area unavailable" : `${reportedArea(hectares)} ha burned`,
      detail,
    };
  }
  const range =
    !archived &&
    start !== null &&
    at !== null &&
    start < at &&
    reportDate.format(start) !== reportDate.format(at);
  return {
    ...report,
    title,
    value: range ? reportDate.formatRange(start, at) : "Flood report",
    detail,
  };
}

function text(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max && !!value.trim();
}

export function readHazardReport(value: unknown): HazardReport | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as HazardReport;
  const { kind, key, title, source, at, timeLabel, lon, lat, detail } = raw;
  if (
    typeof kind !== "string" ||
    !Object.hasOwn(hazardNames, kind) ||
    !text(key, 512) ||
    !key.startsWith(kind + ":") ||
    /[\ud800-\udfff]/u.test(key) ||
    !text(title, 512) ||
    !text(source, 256) ||
    !text(raw.value, 512) ||
    typeof detail !== "string" ||
    detail.length > 1024 ||
    (timeLabel !== undefined && !text(timeLabel, 64)) ||
    (at !== null && (!Number.isInteger(at) || Math.abs(at) > 8.64e15)) ||
    !Number.isFinite(lon) ||
    Math.abs(lon) > 180 ||
    !Number.isFinite(lat) ||
    Math.abs(lat) > 90
  )
    return null;
  return {
    key,
    kind,
    title,
    source,
    at,
    ...(timeLabel ? { timeLabel } : {}),
    lon,
    lat,
    value: raw.value,
    detail,
  };
}

export function sameHazardReport(a: HazardReport, b: HazardReport): boolean {
  return (
    a.key === b.key &&
    a.kind === b.kind &&
    a.title === b.title &&
    a.source === b.source &&
    a.at === b.at &&
    a.timeLabel === b.timeLabel &&
    a.lon === b.lon &&
    a.lat === b.lat &&
    a.value === b.value &&
    a.detail === b.detail
  );
}
