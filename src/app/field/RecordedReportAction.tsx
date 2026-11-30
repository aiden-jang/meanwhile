import type { RecordedSubject } from "./recordedReports";

const reportDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function RecordedReportAction({
  report,
  onOpen,
}: {
  report: RecordedSubject;
  onOpen: (report: RecordedSubject) => void;
}) {
  const { name, endedAt } = report.subject;
  if (endedAt === null) return null;
  const label =
    report.kind === "volcano"
      ? "Latest recorded report"
      : report.subject.track.length > 1
        ? "Latest recorded track"
        : "Recorded advisory";
  return (
    <div className="recorded-report">
      <p role="status">No reports in this time window.</p>
      <button
        id="open-recorded-report"
        className="layer-story-link"
        type="button"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          onOpen(report);
        }}
      >
        <strong>{name}</strong>
        <span>
          {label} · <time dateTime={new Date(endedAt).toISOString()}>{reportDate.format(endedAt)}</time>
        </span>
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
          <path
            d="m6 4 4 4-4 4"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
