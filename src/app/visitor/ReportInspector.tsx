import { ReportAnchor } from "../field/HazardReportReading";
import { ReportMapAction } from "../field/ReportMapAction";
import { reportPosition } from "../field/reportFormat";
import { hazardNames, reportTime } from "./hazardReport";
import type { ReportTarget } from "./observatorySearch";
import { SaveReport } from "./SaveReport";
import "./report-inspector.css";

export function ReportInspector({
  target,
  back,
  visible,
}: {
  target: ReportTarget;
  back: () => void;
  visible: boolean;
}) {
  const { report, saved, collection } = target;
  const { kind, title, lon, lat, value, detail, at, source } = report;
  return (
    <section
      className="report-reading report-inspector"
      data-kind={kind}
      aria-labelledby="hazard-report-title"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || document.querySelector(":popover-open")) return;
        event.preventDefault();
        event.stopPropagation();
        back();
      }}
    >
      {visible && <ReportAnchor lon={lon} lat={lat} recorded />}
      <div className="report-reading-nav">
        <button type="button" onClick={back}>
          <span aria-hidden="true">‹ </span>Back to {collection ? "Saved" : "Find"}
        </button>
        <span>
          {saved ? "Saved · " : ""}
          {hazardNames[kind]}
        </span>
      </div>
      <header className="report-identity">
        <h2 id="hazard-report-title" tabIndex={-1}>
          {title}
        </h2>
        <p>{source}</p>
        <time className="report-time" dateTime={at === null ? undefined : new Date(at).toISOString()}>
          {reportTime(report)}
        </time>
      </header>
      <div className="report-summary">
        <strong>{value}</strong>
        {detail && <p>{detail}</p>}
      </div>
      <div className="report-actions">
        <ReportMapAction {...{ kind, lon, lat }} label={title} />
        <span>{reportPosition(report)}</span>
      </div>
      {!saved && <SaveReport report={report} />}
    </section>
  );
}
