import { useId, useState } from "react";
import type { HazardRow } from "./hazards";
import { reportDate, reportPosition, reportedArea } from "./field/reportFormat";

export const reportColumns = {
  cyclones: { one: "storm report", many: "storm reports", value: "Peak wind" },
  fires: { one: "fire report", many: "fire reports", value: "Burned area" },
  floods: { one: "flood report", many: "flood reports", value: "Last reported" },
  volcanoes: { one: "recorded episode", many: "recorded episodes", value: "Episode recorded" },
};

function ReportValue({ row }: { row: HazardRow }) {
  if (row.kind === "cyclone" && row.peakKmh != null)
    return (
      <>
        {Math.round(row.peakKmh)} <small>km/h</small>
      </>
    );
  if (row.kind === "fire" && row.hectares != null)
    return (
      <>
        {reportedArea(row.hectares)} <small>ha</small>
      </>
    );
  if ((row.kind === "flood" || row.kind === "volcano") && row.reportedAt !== null)
    return <time dateTime={new Date(row.reportedAt).toISOString()}>{reportDate.format(row.reportedAt)}</time>;
  return <small>Unreported</small>;
}

export function HazardList({
  rows,
  column,
  returned,
  onHazard,
}: {
  rows: HazardRow[];
  column: string;
  returned: string | null;
  onHazard: (id: string) => void;
}) {
  const [limit, setLimit] = useState(5);
  const id = useId();
  const remaining = rows.length - limit;
  const showMore = () => {
    const next = rows[limit];
    setLimit(limit + 5);
    if (next) requestAnimationFrame(() => document.getElementById(`hazard-${next.id}`)?.focus());
  };
  return (
    <>
      <div className="report-columns">
        <span>{rows.length > 1 ? "Nearest to map centre" : "Report location"}</span>
        <span aria-hidden="true">{column}</span>
      </div>
      <ul className="hazard-reports" id={id}>
        {rows.slice(0, limit).map((row) => (
          <li key={row.id}>
            <button
              type="button"
              id={`hazard-${row.id}`}
              data-hazard-row={row.id}
              data-returned={returned === row.id || undefined}
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true });
                onHazard(row.id);
              }}
            >
              <span className="report-row-place">
                <strong>{row.name}</strong>
                <small>
                  {row.recordedStorm && "Recorded storm · "}
                  {(row.kind === "volcano" && row.measure) || reportPosition(row)}
                </small>
              </span>
              <span className="report-row-value">
                <span className="sr-only">{column} </span>
                <ReportValue row={row} />
              </span>
              <span aria-hidden="true" className="report-chevron" />
            </button>
          </li>
        ))}
      </ul>
      {remaining > 0 && (
        <button type="button" className="report-show-more" aria-controls={id} onClick={showMore}>
          Show {Math.min(remaining, 5)} more
        </button>
      )}
    </>
  );
}
