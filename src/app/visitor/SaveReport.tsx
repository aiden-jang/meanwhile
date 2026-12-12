import { useState, type ReactNode } from "react";
import { useHazardReports } from "./HazardReports";
import { sameHazardReport, type HazardReport } from "./hazardReport";
import { KeepMark } from "./KeepMark";
import "./save-report.css";

export function SaveReport({ report, children }: { report: HazardReport; children?: ReactNode }) {
  const { saved, save, noticeKey, notice } = useHazardReports();
  const [saving, setSaving] = useState(false);
  const previous = saved.find((entry) => entry.key === report.key);
  const kept = !!previous && sameHazardReport(previous, report);
  const label = kept ? "Report saved" : previous ? "Update saved report" : "Save report";
  return (
    <div className="report-save">
      {children}
      <button
        type="button"
        className="report-save-action"
        aria-disabled={kept || saving}
        onClick={async (event) => {
          event.currentTarget.focus({ preventScroll: true });
          if (kept || saving) return;
          setSaving(true);
          try {
            await save(report);
          } finally {
            setSaving(false);
          }
        }}
      >
        <KeepMark kept={kept} />
        {label}
      </button>
      <span aria-live="polite">{noticeKey === report.key && (!previous || kept) ? notice : ""}</span>
    </div>
  );
}
