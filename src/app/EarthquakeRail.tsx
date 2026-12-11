import type { ComponentProps, ReactNode } from "react";
import type { Quake } from "../data/types";
import type { RampName } from "../globe/ramp";
import { EarthquakeComparisons } from "./EarthquakeComparisons";
import { EarthquakeContext, NearbyEarthquake } from "./EarthquakeContext";
import { EarthquakeInspector } from "./EarthquakeInspector";
import type { boundarySummary } from "./boundarySummary";
import type { FeedSnapshot } from "./feed";
import { clock, compactSpan } from "./format";
import type { Scrub } from "./scrub";
import type { Hit } from "./search";
import type { useArchive } from "./useArchive";
import type { useEarthquakeAnalysis } from "./useEarthquakeAnalysis";
import type { Closest } from "./viewer";

type Inspector = ComponentProps<typeof EarthquakeInspector>;

export function EarthquakeRail({
  analysis,
  snapshot,
  archive,
  archiveControls,
  archiveInspector,
  enabled,
  flat,
  now,
  ramp,
  view,
  viewClock,
  replayAt,
  count,
  windowMs,
  options,
  discovery,
  filters,
  timeline,
  regionalResults,
  nearby,
  query,
  setQuery,
  pick,
  list,
  quiet,
  near,
  hereLabel,
  onLargest,
}: Pick<Inspector, "options" | "discovery" | "filters" | "timeline" | "regionalResults" | "nearby"> & {
  analysis: ReturnType<typeof useEarthquakeAnalysis>;
  snapshot: FeedSnapshot;
  archive: Pick<ReturnType<typeof useArchive>, "archiveBusy" | "archiveDay" | "loadedDay">;
  archiveControls: ReactNode;
  archiveInspector: boolean;
  enabled: boolean;
  flat: boolean;
  now: number;
  ramp: RampName;
  view: Scrub;
  viewClock: string | null;
  replayAt: number | null;
  count: number;
  windowMs: number;
  query: string;
  setQuery: (query: string) => void;
  pick: (hit: Hit) => void;
  list: Omit<Inspector["list"], "quakes" | "empty" | "now" | "archived">;
  quiet: ReturnType<typeof boundarySummary>;
  near: Closest | null;
  hereLabel: string | null;
  onLargest: (quake: Quake) => void;
}) {
  const { archiveBusy, archiveDay, loadedDay } = archive;
  const archived = snapshot.archive !== null;
  const replaying = replayAt !== null;
  const feedsDown =
    !archived &&
    !archiveBusy &&
    snapshot.statuses.usgs.kind === "failing" &&
    snapshot.statuses.emsc.kind === "failing";
  const { strongest, emptyEarthquakes } = analysis;
  return (
    <>
      {archived && archiveInspector && archiveControls}
      {enabled && (
        <EarthquakeInspector
          stats={snapshot.stats}
          discovery={discovery}
          options={options}
          headline={{
            time: archived
              ? `Archive · ${loadedDay ?? archiveDay} UTC`
              : view.at === null
                ? "Live"
                : view.playing
                  ? "Replaying"
                  : `Paused at ${viewClock}`,
            loading:
              snapshot.coveredSince !== null
                ? null
                : feedsDown
                  ? "Neither feed is answering yet."
                  : archiveBusy && archiveDay
                    ? `Asking USGS and EMSC for ${archiveDay}.`
                    : `Loading earthquake reports for the last ${compactSpan(windowMs)}…`,
            count,
            coverage: analysis.coverage.summary,
            moment: replayAt === null ? viewClock : clock(replayAt),
            replaying: replaying || view.playing,
          }}
          filters={filters}
          timeline={timeline}
          query={{
            value: query,
            change: setQuery,
            pickFirst: () => {
              const first = analysis.results.hits[0];
              if (first) pick(first);
            },
          }}
          nearby={nearby}
          clockBins={analysis.clockBins}
          regionalResults={regionalResults}
          list={{ ...list, quakes: analysis.recent, empty: emptyEarthquakes, now, archived }}
        />
      )}
      {!enabled && nearby}
      {(!query || !enabled) && regionalResults}
      {!archived && archiveControls}
      <details className="context-fold" hidden={!enabled}>
        <summary className="disclose text-dim">More context</summary>
        {!replaying && !flat && (
          <EarthquakeContext
            strongest={strongest}
            percent={quiet.parts?.percent ?? null}
            shown={analysis.shown}
            empty={emptyEarthquakes.short}
            now={now}
            archived={archived}
            ramp={ramp}
            onLargest={() => {
              if (strongest) onLargest(strongest);
            }}
          />
        )}
        {!replaying && quiet.note ? (
          <div className="tb-notes">
            <span className="label">Notes</span>
            <p className="text-[11px] leading-relaxed text-faint">{quiet.note}</p>
          </div>
        ) : null}
        <EarthquakeComparisons {...analysis.comparisons} />
        {near && hereLabel !== null && <NearbyEarthquake near={near} label={hereLabel} />}
      </details>
    </>
  );
}
