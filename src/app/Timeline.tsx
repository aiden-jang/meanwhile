import { useRef, useState, type ReactNode } from "react";
import { MAG_MAX, MAG_MIN, rampColorAt, type RampName } from "../globe/ramp";
import { peakCount, type Bar } from "./histogram";
import { WINDOWS } from "./windows";
import { TimeNotes } from "./TimeNotes";
import { TimeControls } from "./TimeControls";
import { clock } from "./format";
import type { PlaybackRate } from "./scrub";
import "./timeline.css";

/* The window as a strip of bars, with the transport under it. See ARCHITECTURE.md#srcapptimelinetsx. */

export interface TimelineProps {
  bars: Bar[];
  ramp: RampName;
  /** How long the window is, in hours. */
  hours: number;
  /** The bucket the pointer is holding, in whole buckets before now, or null. */
  focusHour: number | null;
  onFocusHourChange: (bucketsAgo: number | null) => void;
  onHoursChange: (hours: number) => void;
  /** Pins the event a bar stands for. The bar is the control, not the tick: a 2px tick is not a touch
   * target and the bar already clears 44px. */
  onSelect: (key: string) => void;
  /** How long one bar covers, for the readout and the axis. */
  bucketMs: number;
  /** True while a wider backlog is still arriving, so the strip can say so rather than look empty. */
  fetching: boolean;
  empty: string;
  /** Where the cursor sits across the strip, 0 at the old edge and 1 at now. Live reads as 1. */
  cursor: number;
  /** True when the cursor is standing somewhere rather than following the present. */
  parked: boolean;
  playing: boolean;
  onScrub: (fraction: number) => void;
  /** Moves the cursor by whole buckets, signed. The keyboard path to the transport. */
  onStep: (buckets: number) => void;
  onPlayToggle: () => void;
  onLive: () => void;
  at: number | null;
  end: number;
  rate: PlaybackRate;
  onRateChange: (rate: PlaybackRate) => void;
  /** An archive's right edge is its day end, never the present. */
  archived?: boolean;
  /**
   * How far back each feed can vouch, as a fraction of the window and a duration in words. Drawn here
   * because this strip's axis already is the window, labelled at both ends. A bar needs an axis to be read
   * against, and a second one two blocks away would be the same span measured twice.
   */
  reaches: readonly { id: string; label: string; fraction: number; words: string }[];
  notes: readonly string[];
  /**
   * More about the same events, under the footnotes and above the transport. The size distribution
   * goes here: these bars are counts against time and that chart is counts against magnitude, so
   * they belong together rather than with the play controls between them.
   */
  children?: ReactNode;
}

const localDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const archiveDay = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const utcTime = (at: number) => new Date(at).toISOString().slice(11, 16);
const STRIP_PX = 56;

/* The bars answer "how much" and never "which one". Five is countable on a strip this wide. */
const NOTABLE = 5;
/* The tallest bar stops short of the strip, so a peak reads as a peak rather than as clipping. */
const BAR_MAX_PX = 47;

/*
 * Relative, not a clock time. The buckets are anchored to `now`, so the hour five bars back ends at 05:51
 * rather than 05:00, and printing that is false precision about a boundary nobody chose.
 */
const HOUR_MS = 3_600_000;

/**
 * How long ago a bucket was, in the coarsest unit that does not lie about the bucket's own width. A
 * thirty-hour bucket called "30h ago" reads as a precise moment; it is a day and a bit wide.
 */
const bucketAgo = (bucketsAgo: number, bucketMs: number): string => {
  if (bucketsAgo === 0) return "latest";
  const ms = bucketsAgo * bucketMs;
  if (bucketMs >= 24 * HOUR_MS) return `${Math.round(ms / (24 * HOUR_MS))}d ago`;
  const h = Math.round(ms / HOUR_MS);
  return h >= 48 ? `${Math.round(h / 24)}d ago` : `${h}h ago`;
};

/** What one bucket is, named the way `bucketAgo` names a distance. See ARCHITECTURE.md#srcapptimelinetsx. */
const bucketUnit = (bucketMs: number): { one: string; many: string } => {
  const h = Math.round(bucketMs / HOUR_MS);
  if (h <= 1) return { one: "hour", many: "hours" };
  if (bucketMs >= 24 * HOUR_MS) {
    const d = Math.round(bucketMs / (24 * HOUR_MS));
    return d <= 1 ? { one: "day", many: "days" } : { one: `${d}-day span`, many: `${d}-day spans` };
  }
  return { one: `${h}-hour span`, many: `${h}-hour spans` };
};

/** The axis's left edge. The right is always now. */
const spanLabel = (hours: number): string =>
  hours >= 48 ? `${Math.round(hours / 24)}d ago` : `${hours}h ago`;

export function Timeline({
  bars,
  ramp,
  hours,
  focusHour,
  onHoursChange,
  onFocusHourChange,
  bucketMs,
  fetching,
  empty,
  cursor,
  parked,
  playing,
  onScrub,
  onStep,
  onPlayToggle,
  onLive,
  at,
  end,
  rate,
  onRateChange,
  reaches,
  notes,
  archived = false,
  children,
  onSelect,
}: TimelineProps): JSX.Element {
  const peak = peakCount(bars);
  const tallest = bars.find((b) => b.count === peak && peak > 0);
  const observed = bars.some((b) => b.observed);
  const unobserved = observed && bars.some((b) => !b.observed);
  const held = focusHour === null ? null : (bars.find((b) => b.bucketsAgo === focusHour) ?? null);
  const unit = bucketUnit(bucketMs);

  /* The bars are real buttons, so holding an hour is not mouse-only. See ARCHITECTURE.md#srcapptimelinetsx. */
  const [barAt, setBarAt] = useState(0);
  const barRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusBar = (index: number): void => {
    const next = Math.max(0, Math.min(bars.length - 1, index));
    setBarAt(next);
    barRefs.current[next]?.focus();
  };

  /*
   * Square root, not linear. Counts run from 0 to several hundred once a sequence starts, and linear
   * height turns the other twenty-three hours into a flat line: the strip would show the swarm and hide
   * the day around it. The peak is printed as a number beside them.
   */
  /* Copied before sorting: `bars` is a prop, and sorting it in place reorders the strip itself. Strongest
     chosen, then drawn in time order, because the axis under them is time. */
  const notable = [...bars]
    .filter((b) => b.lead !== null)
    .sort((a, b) => b.lead!.magnitude - a.lead!.magnitude)
    .slice(0, NOTABLE)
    .sort((a, b) => a.lead!.position - b.lead!.position);

  const heightOf = (count: number): number =>
    count === 0 ? 1 : Math.max(3, Math.round(Math.sqrt(count / peak) * BAR_MAX_PX));

  const moment = at ?? (archived ? end - 1 : end);
  const zone = archived ? "UTC" : "local";
  const showTime = archived ? utcTime : clock;
  const time = archived && !parked ? "24:00" : showTime(moment);
  const lead = held?.lead;
  const eventAt = lead ? end - (1 - lead.position) * hours * HOUR_MS : null;
  const state = playing ? "Playing" : parked ? "Paused" : archived ? "Archive" : "Live";
  return (
    <div className="quake-time" data-ramp>
      <div className="time-heading">
        <div className="time-reading">
          <div>
            {state} <span>{archived ? archiveDay.format(moment) : localDay.format(moment)}</span>
          </div>
          <time dateTime={new Date(moment).toISOString()}>
            {time} <small>{zone}</small>
          </time>
        </div>
        {archived ? (
          <span className="time-period">24 hours</span>
        ) : (
          <div className="time-ranges" role="group" aria-label="Window">
            {WINDOWS.map((w) => (
              <button
                key={w.hours}
                type="button"
                onClick={() => onHoursChange(w.hours)}
                aria-pressed={hours === w.hours}
              >
                {w.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="time-plot">
        <div
          className="relative time-bars"
          style={{ height: `${STRIP_PX}px` }}
          onPointerLeave={() => onFocusHourChange(null)}
        >
          <div
            role="group"
            aria-label={`Activity by ${unit.one}`}
            className="flex h-full items-end gap-px"
            onKeyDown={(e) => {
              const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
              if (step !== 0) {
                e.preventDefault();
                focusBar(barAt + step);
                return;
              }
              if (e.key === "Home") {
                e.preventDefault();
                focusBar(0);
                return;
              }
              if (e.key === "End") {
                e.preventDefault();
                focusBar(bars.length - 1);
                return;
              }
              // Let go without leaving the strip, which a pointer does by moving away and a keyboard
              // otherwise could not do at all.
              if (e.key === "Escape") onFocusHourChange(null);
            }}
            /* Released when focus leaves the strip entirely, not when it moves between bars: `relatedTarget`
             is the element gaining focus, and without this every arrow press clears the hold it just set. */
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onFocusHourChange(null);
            }}
          >
            {bars.map((bar, i) => (
              <button
                key={bar.bucketsAgo}
                ref={(node) => {
                  barRefs.current[i] = node;
                }}
                type="button"
                tabIndex={i === barAt ? 0 : -1}
                /* The same words the readout uses, so the two cannot drift, and an hour the buffer never
                 covered says so rather than reading as a quiet hour. */
                aria-label={
                  bar.observed
                    ? `${bar.count} ${bar.count === 1 ? "event" : "events"}, ` +
                      `${bucketAgo(bar.bucketsAgo, bucketMs)}` +
                      (bar.lead === null ? "" : `, largest M${bar.lead.magnitude.toFixed(1)}`)
                    : `Not covered, ${bucketAgo(bar.bucketsAgo, bucketMs)}`
                }
                onClick={() => {
                  if (bar.lead !== null) {
                    barRefs.current[i]?.closest<HTMLElement>(".time-dock")?.hidePopover();
                    onSelect(bar.lead.key);
                  }
                }}
                onFocus={() => {
                  setBarAt(i);
                  onFocusHourChange(bar.bucketsAgo);
                }}
                onPointerEnter={() => onFocusHourChange(bar.bucketsAgo)}
                className={`flex h-full flex-1 cursor-pointer items-end ${
                  // Chrome, not hue: the held hour is an interface state and the fills beside it are data.
                  // A tick at the top of the column plus a lifted backdrop - the backdrop alone was invisible,
                  // since the bar fills most of the cell.
                  bar.bucketsAgo === focusHour
                    ? "border-t border-ink bg-raised"
                    : "border-t border-transparent"
                }`}
              >
                {bar.observed ? (
                  <div
                    className="w-full"
                    style={{
                      height: `${heightOf(bar.count)}px`,
                      background:
                        bar.peak === null
                          ? "var(--color-faint)"
                          : rampColorAt(ramp, (bar.peak - MAG_MIN) / (MAG_MAX - MAG_MIN)),
                      opacity: bar.count === 0 ? 0.35 : 1,
                    }}
                  />
                ) : (
                  /*
                   * A filled block, not an empty bar. An hour the buffer did not cover drawn as a zero-height
                   * bar says the planet was quiet; it says nothing of the sort, the page was not open.
                   */
                  <div className="time-gap h-full w-full" />
                )}
              </button>
            ))}
          </div>

          {/* The notable events, over the bars they belong to. See ARCHITECTURE.md#srcapptimelinetsx. */}
          {notable.map((bar) => (
            <span
              key={bar.lead!.key}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 h-[4px] w-[2px] -translate-x-1/2"
              style={{
                left: `${bar.lead!.position * 100}%`,
                background: rampColorAt(ramp, (bar.lead!.magnitude - MAG_MIN) / (MAG_MAX - MAG_MIN)),
              }}
            />
          ))}
          {parked && (
            <div className="time-future" aria-hidden="true" style={{ width: (1 - cursor) * 100 + "%" }} />
          )}
          <i className="time-cursor" aria-hidden="true" style={{ left: cursor * 100 + "%" }} />
        </div>
        <div className="time-scrub" style={{ backgroundSize: cursor * 100 + "% 3px" }}>
          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={Math.round(cursor * 1000)}
            onChange={(e) => onScrub(Number(e.target.value) / 1000)}
            // Step by buckets so keyboard changes are visible even across a month.
            onKeyDown={(e) => {
              if (e.key === "Home" || e.key === "End") {
                e.preventDefault();
                if (e.key === "Home") onScrub(0);
                else onLive();
                return;
              }
              const by =
                e.key === "ArrowRight" || e.key === "ArrowUp"
                  ? 1
                  : e.key === "ArrowLeft" || e.key === "ArrowDown"
                    ? -1
                    : 0;
              if (by === 0) return;
              e.preventDefault();
              onStep(by);
            }}
            aria-label="Time in the window"
            aria-valuetext={parked ? time + " " + zone : archived ? "End of day" : "Live"}
            aria-keyshortcuts="ArrowLeft ArrowRight Home End Comma Period"
            className="scrub-slider"
          />
        </div>
        <div id="window-scale">
          <span>{archived ? "00:00" : spanLabel(hours)}</span>
          <span className="time-peak font-mono">
            {fetching
              ? "Loading earlier reports…"
              : held
                ? !held.observed && held.count === 0
                  ? `Coverage unavailable · ${bucketAgo(held.bucketsAgo, bucketMs)}`
                  : `${held.count} ${held.count === 1 ? "event" : "events"} · ${bucketAgo(held.bucketsAgo, bucketMs)}`
                : peak > 0 && tallest
                  ? `peak ${peak} · ${bucketAgo(tallest.bucketsAgo, bucketMs)}`
                  : empty}
          </span>
          <span>{archived ? "24:00" : "now"}</span>
        </div>
      </div>
      <TimeControls
        {...{ playing, parked, cursor, archived, onStep, onPlayToggle, onLive, rate, onRateChange }}
      />
      {notable.length > 0 && (
        <div className="time-guide">
          {lead && eventAt !== null ? (
            <span className="time-lead">
              Largest M{lead.magnitude.toFixed(1)} · {showTime(eventAt)} {zone}
            </span>
          ) : (
            "Select a bar to open its strongest event."
          )}
        </div>
      )}
      <TimeNotes {...{ reaches, notes }}>{children}</TimeNotes>
      {/* Only once some hours are observed. A caveat about the blocks, at the moment the whole strip is
          blocks, explains a state the sentence above the rail has already named. */}
      {unobserved ? (
        <p className="mt-2 text-[11px] leading-relaxed text-faint">
          Shaded {unit.many} have incomplete source coverage.
        </p>
      ) : null}
    </div>
  );
}
