import { geographicCoordinates } from "../../globe/orbitReadout";
import { feedSourceLinks, type FeedRow } from "../feedStatus";
import { editionDate } from "./moment";
import { KeepLive } from "./KeepLive";
import type { LiveProps } from "./LiveLanding";
import type { LiveShelf } from "./useLiveShelf";

function status(row: FeedRow, live: LiveProps) {
  const { id, state, lastCheck } = row;
  const checks = lastCheck
    ? new Date(lastCheck).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      })
    : null;
  if (state === "pending") return "Checking…";
  if (state === "off") return "Off";
  if (state === "failed") return checks ? "Delayed · last received " + checks : "Unavailable";
  const quiet =
    id === "usgs" || id === "emsc"
      ? live.snapshot.stats.readings[id] === 0
      : id === "aurora"
        ? false
        : id === "fires" || id === "floods" || id === "volcanoes" || id === "cyclones"
          ? live.app.reports[id].length === 0
          : false;
  return [quiet ? "No reports" : id === "emsc" ? "Connected" : "Available", checks && "checked " + checks]
    .filter(Boolean)
    .join(" · ");
}

export function LiveReading({
  live,
  shelf,
  index,
  close,
}: {
  live: LiveProps;
  shelf: LiveShelf;
  index: number;
  close: () => void;
}) {
  const { app, moment, feeds, shared, saved } = live;
  const point = moment.stops[index]!;
  const report = point.report;
  const at = new Date(moment.at);
  return (
    <>
      <small className="live-kicker">{point.source}</small>
      <h2 id="live-title">{point.name}.</h2>
      <dl className="live-facts">
        <div>
          <dt>Reading</dt>
          <dd>{point.tag}</dd>
        </div>
        <div>
          <dt>Position</dt>
          <dd>{geographicCoordinates(point)}</dd>
        </div>
        <div>
          <dt>UTC</dt>
          <dd>
            {editionDate(moment.at)} · {at.toISOString().slice(11, 19)}
          </dd>
        </div>
        <div>
          <dt>Your time</dt>
          <dd>
            {at.toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
              timeZoneName: "short",
            })}
          </dd>
        </div>
      </dl>
      <p>{point.note}</p>
      {shared && (
        <p>This {saved ? "saved" : "shared"} snapshot hasn’t been verified against the latest feed.</p>
      )}
      <KeepLive shelf={shelf} entry={{ snapshot: moment.snapshot, index }} label="Save this moment" />
      {report && app.discoveries.quake?.key === report && (
        <button
          type="button"
          className="live-line"
          onClick={() => {
            close();
            app.discoveries.inspect(report);
          }}
        >
          Open earthquake report ↗
        </button>
      )}
      <h3>Live sources</h3>
      <p>Feed checks use your local time. Solar positions are calculated.</p>
      {app.reports.archived ? (
        <p>Live updates are paused during archive playback.</p>
      ) : (
        feeds.rows.map((row) => {
          const { id } = row;
          if (id === "wind" || id === "lightning" || id === "radar") return null;
          return (
            <div key={id} className="feed-reading">
              <div className="live-line">
                <a href={feedSourceLinks[id]} target="_blank" rel="noreferrer">
                  {row.label} ↗
                </a>
                <em role="status">{status(row, live)}</em>
              </div>
              {row.state === "failed" && (
                <button
                  type="button"
                  className="live-retry"
                  onClick={() => (id === "usgs" || id === "emsc" ? live.retryQuake(id) : live.retry(id))}
                >
                  Retry<span className="sr-only"> {row.label}</span> ↻
                </button>
              )}
            </div>
          );
        })
      )}
    </>
  );
}
