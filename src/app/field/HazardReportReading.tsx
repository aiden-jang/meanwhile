import { useLayoutEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { EventFrame } from "../../globe/EventFrame";
import { refreshAnnotations } from "../../globe/annotationInput";
import type { MarkSubject } from "../MarkCard";
import { ObservedStormTrack } from "../storm/ObservedStormTrack";
import { reportForMark } from "../visitor/hazardReport";
import { SaveReport } from "../visitor/SaveReport";
import { ReportMapAction } from "./ReportMapAction";
import { reportDate, reportedArea, reportPosition } from "./reportFormat";
import "./reported-reading.css";

const labels = { cyclone: "Cyclone", fire: "Wildfire", flood: "Flood", volcano: "Volcano" };
const eventTypes = { cyclone: "TC", fire: "WF", flood: "FL", volcano: "VO" };

export function ReportAnchor({ lon, lat, recorded }: { lon: number; lat: number; recorded: boolean }) {
  useLayoutEffect(() => refreshAnnotations(), [lon, lat]);
  const stage = document.getElementById("globe-view");
  return (
    stage &&
    createPortal(
      <span
        className="reported-location"
        data-recorded={recorded || undefined}
        data-observation-anchor=""
        data-priority-anchor=""
        data-compact-anchor=""
        data-lon={lon}
        data-lat={lat}
        data-anchor-radius="1.004"
        aria-hidden="true"
      >
        <EventFrame />
      </span>,
      stage,
    )
  );
}

function dateValue(at: number | null) {
  return at == null ? null : <time dateTime={new Date(at).toISOString()}>{reportDate.format(at)}</time>;
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  const present = rows.filter(([, value]) => value != null);
  if (!present.length) return null;
  return (
    <dl className="report-facts">
      {present.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Metric({
  label,
  value,
  unit,
  note,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  note?: string;
}) {
  return (
    <dl className="report-metric">
      <dt>{label}</dt>
      <dd>
        {value}
        {unit && <span className="report-unit"> {unit}</span>}
        {note && <span className="report-time">{note}</span>}
      </dd>
    </dl>
  );
}

function ReportMeasures({ found, archived }: { found: MarkSubject; archived: boolean }) {
  const firstLabel = archived ? "First observation that day" : "First report";
  const lastLabel = archived ? "Record closed" : "Latest report";
  if (found.kind === "fire") {
    const { hectares, startedAt, endedAt } = found.subject;
    return (
      <>
        {hectares != null && <Metric label="Reported burned area" value={reportedArea(hectares)} unit="ha" />}
        <Facts
          rows={[
            [firstLabel, dateValue(startedAt)],
            [archived ? lastLabel : "Latest detection", dateValue(endedAt)],
          ]}
        />
      </>
    );
  }
  if (found.kind === "flood") {
    const { startedAt, endedAt } = found.subject;
    if (startedAt == null && endedAt == null) return null;
    if (endedAt == null) return <Metric label={firstLabel} value={dateValue(startedAt)} />;
    if (startedAt == null) return <Metric label={lastLabel} value={dateValue(endedAt)} />;
    if (archived || startedAt > endedAt)
      return (
        <Facts
          rows={[
            [firstLabel, dateValue(startedAt)],
            [lastLabel, dateValue(endedAt)],
          ]}
        />
      );
    if (reportDate.format(startedAt) === reportDate.format(endedAt))
      return <Metric label="Reported on" value={dateValue(endedAt)} />;
    return <Metric label="Reporting period" value={reportDate.formatRange(startedAt, endedAt)} />;
  }
  const position = reportPosition(found.subject);
  if (found.kind === "volcano") {
    const { endedAt } = found.subject;
    const time = endedAt == null ? null : new Date(endedAt).toISOString().slice(11, 16);
    return (
      <>
        {endedAt != null && (
          <Metric
            label={archived ? "Record closed" : "Episode recorded"}
            value={dateValue(endedAt)}
            note={time && time !== "00:00" ? time + " UTC" : ""}
          />
        )}
        <Facts
          rows={[
            ["Current status", "Unknown"],
            ["Reported position", position],
          ]}
        />
      </>
    );
  }
  const { peakKmh, endedAt, startedAt, track } = found.subject;
  return (
    <>
      {peakKmh != null && <Metric label="Peak wind" value={Math.round(peakKmh)} unit="km/h" />}
      <Facts
        rows={[
          [lastLabel, dateValue(endedAt)],
          [firstLabel, dateValue(startedAt)],
        ]}
      />
      {track.length > 1 && (
        <figure className="report-track">
          <figcaption>
            Observed track <span>{track.length} fixes</span>
          </figcaption>
          <ObservedStormTrack points={track} />
        </figure>
      )}
      <Facts rows={[["Reported position", position]]} />
    </>
  );
}

export function HazardReportReading({
  found,
  archived,
  recorded,
  fromWorld,
  onClose,
}: {
  found: MarkSubject;
  archived: boolean;
  recorded: boolean;
  fromWorld: boolean;
  onClose: () => void;
}) {
  const { kind, subject } = found;
  const kindName = labels[kind];
  const title = (kind === "fire" || kind === "flood" ? subject.country : subject.name) || kindName;
  const provider = archived ? "NASA EONET" : "GDACS";
  const agency =
    subject.source && subject.source.toUpperCase() !== provider
      ? subject.source + " via " + provider
      : provider;
  const sourceUrl = archived
    ? "https://eonet.gsfc.nasa.gov/api/v3/events/" + encodeURIComponent(subject.id)
    : /^[0-9]+$/.test(subject.id)
      ? `https://www.gdacs.org/report.aspx?eventtype=${eventTypes[kind]}&eventid=${subject.id}`
      : null;
  return (
    <section className="report-reading" data-kind={kind} aria-label={kindName + " report"}>
      <ReportAnchor {...subject} recorded={recorded} />
      <div className="report-reading-nav">
        <button id="close-report-reading" type="button" onClick={onClose}>
          {fromWorld ? "‹ Back to previous view" : "‹ Back to reports"}
        </button>
        <span>{kindName} report</span>
      </div>
      <header className="report-identity">
        <h2>{title}</h2>
        {(kind === "fire" || kind === "flood") && (
          <p className="report-position">{reportPosition(subject)}</p>
        )}
        {found.kind === "volcano" && found.subject.country && <p>{found.subject.country}</p>}
      </header>
      <ReportMeasures found={found} archived={archived} />
      <footer className="report-actions">
        <ReportMapAction
          label={title}
          kind={kind}
          lon={subject.lon}
          lat={subject.lat}
          track={found.kind === "cyclone" ? found.subject.track : undefined}
        />
        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`Read the source report from ${agency} (opens in a new tab)`}
          >
            {agency} <span aria-hidden="true">↗</span>
          </a>
        ) : (
          <span>{agency}</span>
        )}
      </footer>
      <SaveReport report={reportForMark(found, archived)} />
    </section>
  );
}
