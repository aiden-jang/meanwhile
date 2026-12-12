import type { FeedStatus } from "../feedStatus";
import { ReportSourceState } from "../field/ReportSourceState";
import { ReportMapAction } from "../field/ReportMapAction";
import { reportDate } from "../field/reportFormat";
import type { Cyclone } from "../../sources/cyclones";
import { geographicCoordinates } from "../../globe/orbitReadout";
import { layerTime } from "../layerTime";
import { TimelineTrack } from "../observations/TimelineTrack";
import { reportForMark } from "../visitor/hazardReport";
import { SaveReport } from "../visitor/SaveReport";
import { ObservedStormTrack } from "./ObservedStormTrack";
import type { LiveStorm } from "./useLiveStorm";
import "./live-storm.css";

export function LiveStormReading({
  storm,
  point,
  fixes,
  index,
  select,
  loading,
  failed,
  retry,
  attempted,
  empty,
  back,
  feeds,
  retryHazard,
  recorded,
}: LiveStorm & {
  back: () => void;
  feeds: FeedStatus;
  retryHazard: (layer: "cyclones") => void;
  recorded: boolean;
}) {
  const label = point.at === null ? geographicCoordinates(point) : layerTime(point.at);
  const missing = loading || failed ? "—" : "Not reported";
  const track = storm.track.length > 1 ? storm.track : fixes;
  return (
    <section className="live-storm" aria-labelledby="live-storm-title">
      <button className="reading-back" type="button" onClick={back}>
        {recorded ? "Back to reports" : "Back to previous view"}
      </button>

      <p className="live-storm-kicker">
        {recorded ? "Recorded cyclone" : storm.ended ? "Recently ended cyclone" : "Tropical cyclone"}
      </p>
      <h2 id="live-storm-title" tabIndex={-1}>
        {storm.name}
      </h2>
      {(storm.peakKmh !== null || storm.endedAt !== null) && (
        <dl className="live-storm-summary">
          {storm.peakKmh !== null && (
            <div>
              <dt>Peak wind</dt>
              <dd>
                {Math.round(storm.peakKmh)} <span>km/h</span>
              </dd>
            </div>
          )}
          {storm.endedAt !== null && (
            <div>
              <dt>Latest report</dt>
              <dd>
                <time dateTime={new Date(storm.endedAt).toISOString()}>
                  {reportDate.format(storm.endedAt)}
                </time>
              </dd>
            </div>
          )}
        </dl>
      )}
      <div className="live-storm-track" role="group" aria-labelledby="live-storm-track-title">
        <div className="live-storm-track-header">
          <h3 id="live-storm-track-title">Reported track</h3>
          <span>
            {index + 1} of {fixes.length}
          </span>
        </div>
        <ObservedStormTrack points={track} />
        <div className="live-storm-position">
          {point.at !== null ? (
            <time dateTime={new Date(point.at).toISOString()}>{label}</time>
          ) : (
            <span>Report time unavailable</span>
          )}
          <span>{geographicCoordinates(point)}</span>
        </div>
        <dl className="live-storm-reading">
          <div>
            <dt>Wind</dt>
            <dd>{point.windKmh === null ? missing : `${Math.round(point.windKmh)} km/h`}</dd>
          </div>
          <div>
            <dt>Pressure</dt>
            <dd>{point.pressureHpa === null ? missing : `${Math.round(point.pressureHpa)} hPa`}</dd>
          </div>
        </dl>
        <div className="live-storm-steps">
          <button
            type="button"
            disabled={index <= 0}
            onClick={() => select(index - 1)}
            aria-label="Previous reported position"
          >
            <span aria-hidden="true">‹</span>
          </button>
          <TimelineTrack max={fixes.length - 1} current={index}>
            <input
              className="scrub-slider live-storm-scrub"
              type="range"
              min={0}
              max={fixes.length - 1}
              value={index}
              disabled={fixes.length < 2}
              aria-label="Storm track position"
              aria-valuetext={`Position ${index + 1} of ${fixes.length}, ${label}`}
              onChange={(event) => select(event.currentTarget.valueAsNumber)}
            />
          </TimelineTrack>
          <button
            type="button"
            disabled={index >= fixes.length - 1}
            onClick={() => select(index + 1)}
            aria-label="Next reported position"
          >
            <span aria-hidden="true">›</span>
          </button>
        </div>
        <div className="storm-advisory-state">
          <span role="status">
            {loading
              ? "Checking advisory…"
              : failed
                ? "Advisory unavailable"
                : empty
                  ? "No advisory readings published"
                  : attempted
                    ? "Advisory received"
                    : ""}
          </span>
          {(failed || empty || (attempted && loading)) && (
            <button type="button" onClick={retry} disabled={loading}>
              Retry advisory
            </button>
          )}
        </div>
      </div>
      <SaveReport report={reportForMark({ kind: "cyclone", subject: storm }, false, point)}>
        <ReportMapAction kind="cyclone" label={storm.name} lon={point.lon} lat={point.lat} track={track} />
      </SaveReport>
      <ReportSourceState
        source={feeds.rows.find(({ id }) => id === "cyclones")}
        hasReports
        retry={() => retryHazard("cyclones")}
      />
    </section>
  );
}

export function LiveStormSources({ storm }: { storm: Cyclone }) {
  return (
    <details className="live-storm-sources">
      <summary>Sources &amp; times</summary>
      <p>
        Storm positions are reported in UTC by {storm.source ? `${storm.source} via ` : ""}
        <a href={`https://www.gdacs.org/report.aspx?eventid=${encodeURIComponent(storm.id)}&eventtype=TC`}>
          GDACS
        </a>
        .
      </p>
      <p>
        <a href="https://www.rainviewer.com/">RainViewer</a> radar uses its own scan times. Radar coverage
        varies by location.
      </p>
    </details>
  );
}
