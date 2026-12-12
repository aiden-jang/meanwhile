import { readHazardReport, type HazardReport } from "./hazardReport";

const limit = 64;
const maxLength = 256_000;

export function readSavedReports(text: string | null): HazardReport[] {
  if (!text || text.length > maxLength) return [];
  try {
    const data: unknown = JSON.parse(text);
    if (!Array.isArray(data)) return [];
    const reports = new Map<string, HazardReport>();
    for (const item of data) {
      const report = readHazardReport(item);
      if (report && !reports.has(report.key)) reports.set(report.key, report);
      if (reports.size === limit) break;
    }
    return [...reports.values()];
  } catch {
    return [];
  }
}

export function keepReport(current: HazardReport[], report: HazardReport, restoreIndex?: number) {
  const existing = current.findIndex((entry) => entry.key === report.key);
  // An update in another tab takes precedence over undoing a removal here.
  if (restoreIndex !== undefined && existing >= 0) return current;
  const next = current.filter((entry) => entry.key !== report.key);
  if (next.length >= limit) return null;
  next.splice(restoreIndex ?? 0, 0, report);
  return JSON.stringify(next).length <= maxLength ? next : null;
}
