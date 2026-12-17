import type { Reading } from "../../data/types";
import { hazardLayers, mapLayerNames } from "../layerVisibility";
import { normalizeStoryQuery } from "../storyIndex";
import type { HazardReportData } from "./HazardReports";
import { reportForMark, reportForQuake, sameHazardReport, type HazardReport } from "./hazardReport";

export interface ReportMatch {
  key: string;
  report: HazardReport;
  current: boolean;
  saved: boolean;
}

const limit = 12;
const readingText = new WeakMap<Reading, string>();

function searchable(reading: Reading) {
  let text = readingText.get(reading);
  if (text === undefined) {
    text = normalizeStoryQuery(reading.place + " " + reading.source);
    readingText.set(reading, text);
  }
  return text;
}

export function findReports(
  query: string,
  data: HazardReportData,
  saved: readonly HazardReport[],
): ReportMatch[] {
  const normalized = normalizeStoryQuery(query);
  if (!normalized) return [];
  const terms = normalized.split(/\s+/);
  const matches = (text: string) => {
    const folded = normalizeStoryQuery(text);
    return terms.every((term) => folded.includes(term));
  };
  const results = new Map<string, ReportMatch>();
  const add = (report: HazardReport, current: boolean) => {
    const latest = results.get("report:" + report.key);
    if (latest && sameHazardReport(latest.report, report)) {
      if (!current) latest.saved = true;
      return;
    }
    const key = (current ? "report:" : "saved-report:") + report.key;
    results.set(key, { key, report, current, saved: !current });
  };
  const include = (report: HazardReport, current: boolean) => {
    const fields = [
      mapLayerNames[hazardLayers[report.kind]],
      report.title,
      report.source,
      report.detail,
      report.value,
    ];
    if (matches(fields.join(" "))) add(report, current);
  };
  if (!data.archived) {
    // The store can hold 50,000 quakes. Format only the newest matching readings.
    const layer = normalizeStoryQuery(mapLayerNames.earthquakes);
    const remaining = terms.filter((term) => !layer.includes(term));
    const quakes = data.quakes.newest(limit, (quake) =>
      remaining.every((term) => quake.readings.some((reading) => searchable(reading).includes(term))),
    );
    for (const quake of quakes) add(reportForQuake(quake), true);
    for (const subject of data.cyclones) include(reportForMark({ kind: "cyclone", subject }), true);
    for (const subject of data.fires) include(reportForMark({ kind: "fire", subject }), true);
    for (const subject of data.floods) include(reportForMark({ kind: "flood", subject }), true);
    for (const subject of data.volcanoes) include(reportForMark({ kind: "volcano", subject }), true);
  }
  for (const report of saved) include(report, false);
  const exact = (report: HazardReport) => Number(normalizeStoryQuery(report.title) === normalized);
  return [...results.values()]
    .sort((a, b) => exact(b.report) - exact(a.report) || (b.report.at ?? 0) - (a.report.at ?? 0))
    .slice(0, limit);
}
