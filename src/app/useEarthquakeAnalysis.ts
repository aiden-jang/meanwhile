import { useMemo } from "react";
import { BASELINE_MIN_MAGNITUDE, comparableCount, rankDay, type Span } from "../data/baseline";
import { matches, passesMagnitude, passesSource, windowStart } from "../data/filter";
import type { Store } from "../data/store";
import type { Filters, Quake } from "../data/types";
import { diurnal } from "./diurnal";
import { earthquakeCoverage, earthquakeEmpty, earthquakeReach } from "./earthquakeStatus";
import type { FeedSnapshot } from "./feed";
import { corroborationNote } from "./format";
import { sizesOf } from "./gutenberg";
import { histogram, totalIn } from "./histogram";
import { search } from "./search";
import { superlativeFor } from "./superlative";
import { versusReference } from "./versus";

function sortedTimes(store: Store, keep: (quake: Quake) => boolean): number[] {
  const times: number[] = [];
  store.forEach((quake) => {
    if (keep(quake)) times.push(quake.primary.time);
  });
  return times.sort((a, b) => a - b);
}

function within(times: readonly number[], from: number, to: number): number {
  if (from > to) return 0;
  function bound(at: number, after: boolean) {
    let lo = 0;
    let hi = times.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const time = times[mid]!;
      if (time < at || (after && time === at)) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  return bound(to, true) - bound(from, false);
}

export function useEarthquakeAnalysis(
  store: Store,
  snapshot: FeedSnapshot,
  filters: Filters,
  {
    clockAt,
    now,
    query,
    revealAt,
    replaying,
    focusHour,
    archiveBusy,
  }: {
    clockAt: () => number;
    now: number;
    query: string;
    revealAt: number | null;
    replaying: boolean;
    focusHour: number | null;
    archiveBusy: boolean;
  },
) {
  const { archive, revision, covered, coveredSince, statuses } = snapshot;
  const archived = archive !== null;
  // Share one sampled instant across store scans. The wall clock can update labels without invalidating them.
  const catalogue = useMemo(
    () => ({ revision, at: clockAt(), store, filters }),
    [revision, clockAt, store, filters],
  );
  const recent = useMemo(
    () => catalogue.store.newest(60, (q) => matches(q, catalogue.filters, catalogue.at)),
    [catalogue],
  );
  const results = useMemo(
    () => search(query, catalogue.store, catalogue.filters, clockAt()),
    [query, catalogue, clockAt],
  );
  const clockBins = useMemo(
    () => diurnal(catalogue.store.forEach, catalogue.filters, catalogue.at),
    [catalogue],
  );
  const sizes = useMemo(() => sizesOf(catalogue.store, catalogue.filters, catalogue.at), [catalogue]);
  const coverage = earthquakeCoverage(snapshot, filters, now);
  const { from, partial, waiting } = coverage;
  // Corroboration is meaningful only over the interval that both agencies covered.
  const overlapFrom =
    covered.usgs !== null && covered.emsc !== null ? Math.max(covered.usgs, covered.emsc) : null;
  const { bars, strongest, bucketMs, energyShare, energyTotal, overlap, reported } = useMemo(
    () => histogram(catalogue.store.forEach, catalogue.filters, catalogue.at, from, overlapFrom),
    [catalogue, from, overlapFrom],
  );
  const focusSpan = useMemo(() => {
    if (focusHour === null) return null;
    const at = clockAt();
    return { from: at - (focusHour + 1) * bucketMs, to: at - focusHour * bucketMs };
  }, [focusHour, bucketMs, clockAt]);
  const shown = totalIn(bars);
  const held = revealAt !== null;
  // A held cursor or rolling window can advance without another catalogue scan.
  const visibleTimes = useMemo(() => {
    if (!held) return null;
    const { store, filters } = catalogue;
    return sortedTimes(
      store,
      (q) => passesMagnitude(q, filters.minMagnitude) && passesSource(q, filters.sources),
    );
  }, [catalogue, held]);
  const revealedNow =
    visibleTimes && revealAt !== null ? within(visibleTimes, now - filters.windowMs, revealAt) : null;
  const emptyEarthquakes = earthquakeEmpty({
    waiting: waiting || (archiveBusy && !archived),
    unavailable:
      !archived && !archiveBusy && [...filters.sources].every((id) => statuses[id].kind === "failing"),
    reported,
    earlierUnavailable: !archived && !archiveBusy && from === null && !waiting,
    archived,
    partial,
    hasSources: filters.sources.size > 0,
  });
  const partialArchive =
    archive?.answered && Object.values(archive.answered).some((answer) => !answer || answer.truncated);
  const { complete } = windowStart(now, filters.windowMs, partialArchive ? null : coveredSince);
  const hours = Math.round(filters.windowMs / 3_600_000);
  const baselineSpan: Span | null =
    filters.windowMs === 86_400_000 ? "day" : filters.windowMs === 604_800_000 ? "week" : null;
  const hasShown = (revealedNow ?? shown) > 0;
  const baselinePeriod = !replaying && (archived ? "day" : complete && hasShown ? baselineSpan : null);
  const hasLiveBaseline = !archived && Boolean(baselinePeriod);
  const baselineTimes = useMemo(
    () =>
      hasLiveBaseline
        ? sortedTimes(catalogue.store, (q) => passesMagnitude(q, BASELINE_MIN_MAGNITUDE))
        : null,
    [catalogue, hasLiveBaseline],
  );
  const archivedCount = useMemo(
    () => (archive && !replaying ? comparableCount(catalogue.store, archive.from, archive.to) : null),
    [archive, catalogue, replaying],
  );
  const baselineCount = baselineTimes ? within(baselineTimes, now - filters.windowMs, now) : archivedCount;
  const baseline = useMemo(
    () => (baselinePeriod && baselineCount !== null ? rankDay(baselineCount, true, baselinePeriod) : null),
    [baselineCount, baselinePeriod],
  );
  const ceiling = useMemo(
    () => superlativeFor(strongest, archive?.from ?? clockAt()),
    [strongest, archive, clockAt],
  );
  const versus = useMemo(() => versusReference(energyTotal), [energyTotal]);
  const { rows: reaches, note } = earthquakeReach(snapshot, now, filters.windowMs);
  const timelineNotes = [note, corroborationNote(overlap, overlapFrom, now, filters.windowMs)].filter(
    (value): value is string => value !== null,
  );

  return {
    bars,
    bucketMs,
    clockBins,
    coverage,
    emptyEarthquakes,
    focusSpan,
    hours,
    reaches,
    recent,
    results,
    revealedNow,
    shown,
    sizes,
    strongest,
    timelineNotes,
    comparisons: {
      baseline,
      baselineSpan,
      energyShare: strongest && !replaying && complete ? energyShare : null,
      ceiling: strongest && !replaying && complete && hasShown ? ceiling : null,
      versus: !replaying && complete ? versus : null,
    },
  };
}
