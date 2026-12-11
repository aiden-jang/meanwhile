import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Quake } from "../data/types";
import { ago, depth, place, reportedBy, SOURCE_NAMES } from "./format";
import { RecentEarthquakeReport, ReportIcon } from "./RecentEarthquakeReport";
import { newsIn } from "./announce";
import type { earthquakeEmpty } from "./earthquakeStatus";

/* The list of recent events. One list, for everybody. See ARCHITECTURE.md#srcappeventlisttsx. */

export interface EventListProps {
  quakes: readonly Quake[];
  selected: string | null;
  onSelect: (key: string | null) => void;
  onOpenDetails: (key: string) => void;
  onClearFilters: () => void;
  /** Events at or above this magnitude are announced. Below it, they arrive silently. */
  announceAbove: number;
  /** The events that genuinely just arrived. Handed out from here rather than recomputed elsewhere,
   * because `newsIn` is the one place that knows an event being new to a list is not the same as it
   * being new, and a second implementation is a second chance to announce a cold-load backlog. */
  onNews?: (magnitudes: number[]) => void;
  onAnnounceAboveChange: (value: number) => void;
  empty: ReturnType<typeof earthquakeEmpty>;
  /** The clock every age in this list is measured against. Passed in, because on an archived day it is
   * the end of that day: `Date.now()` put "99d" on every row while the title block said "13h". */
  now: number;
  /** True on an archived day, so "just now" does not describe a finished one. */
  archived?: boolean;
}

/** One event, as a sentence rather than a row of fields. */
function sentence(quake: Quake, now: number, archived = false): string {
  const r = quake.primary;
  const kind = r.kind === "earthquake" ? "earthquake" : r.kind;
  const revised = quake.readings.flatMap((x) =>
    x.revision ? [`${SOURCE_NAMES[x.source]} first reported ${x.revision.fromMagnitude.toFixed(1)}`] : [],
  );
  return (
    `Magnitude ${r.magnitude.toFixed(1)} ${kind}, ${place(r.place)}, ${ago(r.time, now, archived)}, ` +
    `${depth(r)} deep, reported by ${reportedBy(quake)}.` +
    // The announcement carries the value where the row carries only the word. A row can be pinned to find
    // out what changed; an announcement has already gone by.
    (revised.length > 0 ? ` Revised: ${revised.join(", ")}.` : "")
  );
}

export function AnnounceEarthquakes({
  announceAbove,
  onAnnounceAboveChange,
}: Pick<EventListProps, "announceAbove" | "onAnnounceAboveChange">) {
  return (
    <details>
      <summary className="disclose text-[11px] text-faint hover:text-dim">
        Announce at M{announceAbove.toFixed(1)} and above
      </summary>
      <label className="sr-only" htmlFor="announce">
        Announce events at or above magnitude {announceAbove.toFixed(1)}
      </label>
      <input
        id="announce"
        className="slider"
        type="range"
        min="1"
        max="7"
        step="0.5"
        value={announceAbove}
        onChange={(event) => onAnnounceAboveChange(Number(event.target.value))}
      />
    </details>
  );
}

const pageSize = 5;

export function EventList({
  quakes,
  selected,
  onSelect,
  onOpenDetails,
  onClearFilters,
  announceAbove,
  onNews,
  empty,
  now,
  archived = false,
}: EventListProps): JSX.Element {
  const [filterOpen, setFilterOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [minimum, setMinimum] = useState("");
  const [limit, setLimit] = useState(pageSize);
  const [cursor, setCursor] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const nextPageFocus = useRef<number | null>(null);
  const announced = useRef(new Set<string>());
  const [announcement, setAnnouncement] = useState("");

  /* The live region, gated by magnitude and by the clock. See ARCHITECTURE.md#srcappeventlisttsx. */
  useEffect(() => {
    /*
      The real clock here, not the archived one: this decides what genuinely arrived, which only happens
      while live. It stays out of the dependency list below, because the displayed clock ticks every second
      and an effect that reran at 1Hz would run `newsIn` sixty times a minute to answer "nothing arrived".
    */
    const fresh = newsIn(quakes, announced.current, announceAbove, Date.now());
    for (const q of quakes) announced.current.add(q.key);
    if (announced.current.size > 4000) announced.current = new Set(quakes.map((q) => q.key));
    if (fresh.length === 0) return;
    onNews?.(fresh.map((q) => q.primary.magnitude));
    const spoken = Date.now();
    setAnnouncement(
      fresh.length === 1
        ? sentence(fresh[0]!, spoken)
        : `${fresh.length} new earthquakes above magnitude ${announceAbove.toFixed(1)}. Largest: ` +
            sentence([...fresh].sort((a, b) => b.primary.magnitude - a.primary.magnitude)[0]!, spoken),
    );
  }, [quakes, announceAbove, onNews]);

  const term = query.trim().toLowerCase();
  const matches = quakes.filter(
    ({ primary }) =>
      primary.place.toLowerCase().includes(term) && (!minimum || primary.magnitude >= Number(minimum)),
  );
  const pinnedIndex = selected === null ? -1 : matches.findIndex((q) => q.key === selected);
  const visible = matches.slice(0, Math.max(limit, pinnedIndex + 1));
  const tabKey = visible.some((q) => q.key === cursor) ? cursor : visible[0]?.key;

  useLayoutEffect(() => {
    if (filterOpen) search.current?.focus({ preventScroll: true });
  }, [filterOpen]);
  useLayoutEffect(() => {
    if (nextPageFocus.current !== null) {
      const buttons = list.current?.querySelectorAll<HTMLButtonElement>(".q-report");
      buttons?.[nextPageFocus.current]?.focus();
      nextPageFocus.current = null;
    }
  }, [limit]);

  function changeFilter(nextQuery: string, nextMinimum: string) {
    setQuery(nextQuery);
    setMinimum(nextMinimum);
    if (selected !== null) onSelect(null);
    setLimit(pageSize);
    setCursor(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const rows = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(".q-report"));
    if (event.key === "Escape" && selected !== null) {
      event.preventDefault();
      event.stopPropagation();
      rows.find((row) => row.getAttribute("aria-current") === "true")?.focus();
      onSelect(null);
      return;
    }
    const current = rows.indexOf(event.target as HTMLButtonElement);
    if (current < 0) return;
    const target: Record<string, number> = {
      ArrowDown: Math.min(current + 1, rows.length - 1),
      ArrowUp: Math.max(current - 1, 0),
      Home: 0,
      End: rows.length - 1,
    };
    const next = target[event.key];
    if (next !== undefined) {
      event.preventDefault();
      rows[next]?.focus();
    }
  }

  return (
    <div className="q-recent">
      <div className="q-toolbar">
        <h3>Recent reports</h3>
        <button
          type="button"
          className={term || minimum ? "q-filter q-active-filter" : "q-filter"}
          aria-label="Filter recent reports"
          aria-expanded={filterOpen}
          aria-controls="recent-report-filters"
          onClick={() => setFilterOpen(!filterOpen)}
        >
          <ReportIcon name="filter" /> Filter
        </button>
      </div>
      <div id="recent-report-filters" className="q-choose" hidden={!filterOpen}>
        <input
          type="search"
          ref={search}
          value={query}
          placeholder="Place or region"
          aria-label="Find recent reports by place"
          onChange={(event) => changeFilter(event.currentTarget.value, minimum)}
        />
        <label className="q-mag-select">
          Minimum magnitude
          <select value={minimum} onChange={(event) => changeFilter(query, event.currentTarget.value)}>
            <option value="">Any</option>
            {[3, 4, 5, 6].map((value) => (
              <option key={value} value={value}>
                M{value}+
              </option>
            ))}
          </select>
        </label>
      </div>
      <section
        id="recent-earthquakes"
        aria-label="Recent earthquakes"
        data-empty={visible.length === 0 || undefined}
      >
        {visible.length === 0 && (
          <p className="q-no-rows">
            <span role="status">
              {quakes.length > 0 ? "No recent reports match these filters." : empty.text}
            </span>
            {quakes.length === 0 && empty.kind === "filtered" && (
              <button
                type="button"
                className="ml-2 min-h-8 cursor-pointer text-ink underline underline-offset-4"
                onClick={onClearFilters}
              >
                Clear filters
              </button>
            )}
          </p>
        )}
        <ul ref={list} className="q-list" onKeyDown={onKeyDown}>
          {visible.map((quake) => (
            <RecentEarthquakeReport
              quake={quake}
              key={quake.key}
              now={now}
              archived={archived}
              selected={quake.key === selected}
              tabbable={tabKey === quake.key}
              onFocus={() => setCursor(quake.key)}
              onSelect={() => onSelect(quake.key === selected ? null : quake.key)}
              onOpenDetails={() => onOpenDetails(quake.key)}
            />
          ))}
        </ul>
      </section>
      {visible.length < matches.length && (
        <button
          type="button"
          className="q-more"
          onClick={() => {
            nextPageFocus.current = visible.length;
            setLimit(visible.length + pageSize);
          }}
        >
          More reports <ReportIcon name="more" />
        </button>
      )}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
