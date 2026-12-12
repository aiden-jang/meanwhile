import { feltNote, shakingWord } from "./felt";
import { EventScience } from "./EventScience";
import type { StartInspection } from "./useEventInspection";
import { CopyLink } from "./CopyLink";
import { EventTime } from "./EventTime";
import { useMemo, useRef } from "react";
import type { Filters, Quake } from "../data/types";
import type { RampName } from "../globe/ramp";
import type { Store } from "../data/store";
import { depthClass, findNearby } from "./nearby";
import { antipodeOf, FRONT_ARCS, frontLengthKm } from "../geo/antipode";
import { NearbyActivity } from "./NearbyActivity";
import { QuakeSourceDetails } from "./QuakeSourceDetails";
import { reportForQuake } from "./visitor/hazardReport";
import { SaveReport } from "./visitor/SaveReport";
import { sectionThrough, type SectionLine } from "./section";
import { daylight, solarClock, solarHour, sunElevation } from "../geo/sun";
import { ago, boundaryNote, coordinates, depth, farSideNote, magnitude, place } from "./format";

import "./earthquake-report.css";

/* The pinned event, in full. See ARCHITECTURE.md#srcappdetailpaneltsx. */

export interface DetailPanelProps {
  /** False while the panel is leaving. It stays mounted, holding its last event, to animate out. */
  open: boolean;
  inline?: boolean;
  quake: Quake;
  ramp: RampName;
  /** True when the current filters exclude this event, so the globe is not drawing it. */
  excluded: boolean;
  /** The feed's revision, so the neighbour search reruns on new data and not on the clock. */
  revision: number;
  /**
   * The clock this panel measures against: the end of an archived day, or the present. Read from
   * `Date.now()` before, which put "99 days ago" on a picture of 2026-05-15 and fed the neighbour search
   * a window ending today.
   */
  now: number;
  /** True on an archived day, so ages name that day's end rather than the present. */
  archived?: boolean;
  store: Store;
  filters: Filters;
  onClose: () => void;
  onRupture: () => void;
  onInspect?: StartInspection | null;
  /**
   * Opens a cross-section through this event, across the local trend. Shift-dragging the map was the only
   * way in: undiscoverable on a mouse and impossible on a touch screen, where there is no shift to hold.
   */
  onSection: (line: SectionLine) => void;
  /** Whether this event's far side is currently drawn, and the toggle for it. */
  farSide: boolean;
  onFarSide: (on: boolean) => void;
  /** Km to the nearest plate boundary, or null until the boundary file has loaded. */
  boundaryKm: number | null;
  /** Pins another event. The panel is how you walk a swarm, so it needs to be able to move the pin. */
  onSelect: (key: string) => void;
}

function Field({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function DetailPanel({
  open,
  inline = false,
  quake,
  store,
  filters,
  ramp,
  excluded,
  revision,
  now,
  archived = false,
  onClose,
  onInspect,
  onRupture,
  onSection,
  farSide,
  onFarSide,
  boundaryKm,
  onSelect,
}: DetailPanelProps): JSX.Element {
  const title = useRef<HTMLHeadingElement>(null);
  const r = quake.primary;
  /* Recomputed on new data, not on the clock. See ARCHITECTURE.md#srcappdetailpaneltsx. */
  const near = useMemo(
    () => findNearby(store, quake, filters, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, quake.key, filters, revision],
  );
  const klass = depthClass(r.depthKm);
  const boundary = boundaryNote(boundaryKm);
  const felt = feltNote(r.felt);
  const shaking = shakingWord(r.shaking ?? 0);
  function selectNearby(key: string) {
    onSelect(key);
    // A ranked row or the last step in a sequence can disappear when the new report opens.
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) title.current?.focus();
    });
  }
  return (
    <aside
      aria-label="Pinned earthquake"
      data-open={open}
      // Leave the reading order before the exit transition finishes.
      aria-hidden={!open}
      className={
        inline
          ? "quake-report cutaway-report-detail"
          : "quake-report zone-panel flex w-[var(--panel-w)] flex-col overflow-y-auto border-l border-hairline bg-deck p-5 max-xl:w-full"
      }
    >
      {!inline && (
        <div className="rp-topline flex justify-between">
          <div className="label">Pinned event</div>
          <button
            type="button"
            onClick={onClose}
            className="flex cursor-pointer items-center justify-center text-[12px] text-dim transition-colors hover:text-ink"
          >
            Close
          </button>
        </div>
      )}

      <header className="rp-headline">
        <div className="rp-magnitude">
          <span>{magnitude(r)}</span>
          <span data-magscale>{r.scale}</span>
        </div>
        <div className="rp-identity">
          <h2 className="event-place" ref={title} tabIndex={-1}>
            {place(r.place).trim() || "Unnamed epicentre"}
          </h2>
          <div>
            <EventTime at={r.time} /> · {ago(r.time, now, archived)}
          </div>
        </div>
      </header>
      {excluded ? (
        <p className="mt-3 border-l border-hairline pl-2.5 text-[11px] leading-relaxed text-dim">
          Outside the current filters, so it is not on the globe. Everything below still describes it.
        </p>
      ) : null}

      {r.kind !== "earthquake" ? (
        <div className="mt-2 border-l border-hairline pl-2.5 text-[11px] text-dim">
          recorded as a {r.kind}
        </div>
      ) : null}

      <NearbyActivity
        nearby={near}
        quake={quake}
        store={store}
        ramp={ramp}
        onReplay={onInspect ?? null}
        onSelect={selectNearby}
      />

      <section className="rp-facts" aria-label="Measurements">
        <h3 className="rp-facts-heading">Measurements</h3>
        <div className="rp-depth">
          <div className="rp-depth-reading">
            <span>{klass ? `Depth · ${klass}` : "Depth"}</span>
            <strong>{depth(r)}</strong>
          </div>
          <button
            type="button"
            className="rp-section-action"
            aria-label="Show depth cross-section"
            onClick={() => onSection(sectionThrough(r.lon, r.lat, near.trendDeg))}
          >
            Depth cross-section
          </button>
        </div>
        <dl className="rp-measurements">
          <Field label="Position" value={coordinates(r)} />
          {boundary && <Field label="Boundary" value={boundary} />}
          {felt && <Field label="Felt reports" value={felt} />}
          {shaking && <Field label="Shaking" value={`up to ${shaking}, modelled`} />}
          <Field
            label="Local solar time at the epicenter"
            value={`${solarClock(solarHour(r.lon, r.time))} · ${daylight(sunElevation(r.lon, r.lat, r.time))}`}
          />
        </dl>
      </section>

      <QuakeSourceDetails quake={quake} />
      <SaveReport report={reportForQuake(quake)} />
      <EventScience quake={quake} onInspect={onInspect ?? null} onRupture={onRupture} />

      <p className="mt-4 text-[11px] leading-relaxed text-faint">
        Hover another event to measure from this one.
      </p>

      {/* Present exactly while the figure is. In the panel rather than the legend, because the legend
          describes what is always on the globe and this is five arcs about one epicentre. */}
      {farSide ? (
        <p className="mt-3 border-l border-hairline pl-2.5 text-[11px] leading-relaxed text-dim">
          {farSideNote(FRONT_ARCS, frontLengthKm, antipodeOf(r.lon, r.lat))}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2 pb-1">
        {/* Far-side rings show geometry, without claiming a modeled arrival time. */}
        <button
          type="button"
          aria-pressed={farSide}
          onClick={() => onFarSide(!farSide)}
          className={`cursor-pointer border px-3 py-2 text-[11px] transition-colors ${
            farSide
              ? "border-faint bg-raised text-ink"
              : "border-hairline text-dim hover:bg-raised hover:text-ink"
          }`}
        >
          Show opposite side
        </button>
        <CopyLink key={quake.key} />
      </div>
    </aside>
  );
}
