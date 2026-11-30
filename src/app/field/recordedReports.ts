import type { Cyclone } from "../../sources/cyclones";
import type { Volcano } from "../../sources/volcanoes";
import type { MarkSubject } from "../MarkCard";

export type RecordedSubject = Extract<MarkSubject, { kind: "volcano" | "cyclone" }>;
export type RecordedReports = {
  volcanoes: readonly Volcano[];
  cyclones: readonly Cyclone[];
  recordedCyclone: Cyclone | undefined;
  allowed: boolean;
  onOpen: (report: RecordedSubject) => void;
};

export function latestRecordedReport(
  reports: RecordedReports,
  layer: string | null,
  now: number,
): RecordedSubject | null {
  if (!reports.allowed) return null;
  if (layer === "cyclones") {
    const subject =
      reports.recordedCyclone ??
      latestEnded(
        reports.cyclones.filter((storm) => storm.ended),
        now,
      );
    return subject ? { kind: "cyclone", subject } : null;
  }
  if (layer === "volcanoes") {
    const subject = latestEnded(reports.volcanoes, now);
    return subject ? { kind: "volcano", subject } : null;
  }
  return null;
}

function latestEnded<T extends { endedAt: number | null }>(reports: readonly T[], now: number) {
  let newest: T | undefined;
  for (const report of reports) {
    if (report.endedAt !== null && report.endedAt <= now && report.endedAt > (newest?.endedAt ?? 0))
      newest = report;
  }
  return newest;
}
