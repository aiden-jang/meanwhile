import { useMemo } from "react";
import { hazardLayers } from "../layerVisibility";
import { LayerIcon } from "../LayerIcon";
import { useHazardReports } from "./HazardReports";
import { hazardNames, reportTime } from "./hazardReport";
import { findReports, type ReportMatch } from "./findReports";
import type { ExploreTarget } from "./observatorySearch";
import "./find-reports.css";

export function useFindReports(query: string, held: ReportMatch[] | undefined) {
  const { data, saved } = useHazardReports();
  const { archived, quakes, revision, cyclones, fires, floods, volcanoes } = data;
  return useMemo(
    () =>
      held ?? findReports(query, { archived, quakes, revision, cyclones, fires, floods, volcanoes }, saved),
    [held, query, saved, archived, quakes, revision, cyclones, fires, floods, volcanoes],
  );
}

export function FindReportResults({
  reports,
  primary,
  choose,
  explore,
}: {
  reports: ReportMatch[];
  primary: string | undefined;
  choose: (result: string, next: () => void) => void;
  explore: (target: ExploreTarget) => void;
}) {
  if (!reports.length) return null;
  return (
    <section className="find-results" aria-label="Reports">
      <h3>Reports</h3>
      {reports.map(({ key, report, current, saved }) => (
        <button
          type="button"
          className="find-result find-report"
          key={key}
          data-find-result={key}
          data-find-primary={primary === key || undefined}
          onClick={() => choose(key, () => explore({ kind: "report", report, saved: !current }))}
        >
          <LayerIcon layer={hazardLayers[report.kind]} />
          <span>
            <strong>{report.title}</strong>
            <small>
              {saved && (current ? "Saved · " : "Saved reading · ")}
              {hazardNames[report.kind]} · {report.value}
            </small>
            <small>
              {report.source} · {reportTime(report)}
            </small>
          </span>
          <span aria-hidden="true">→</span>
        </button>
      ))}
    </section>
  );
}
