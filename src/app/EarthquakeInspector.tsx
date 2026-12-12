import { useRef, useState, type ComponentProps, type ReactNode } from "react";
import { TimelineDock } from "./TimelineDock";
import { EarthquakeHeadline } from "./EarthquakeHeadline";
import { AnnounceEarthquakes, EventList } from "./EventList";
import type { FeedSnapshot } from "./feed";
import { Dial } from "./Dial";
import "./earthquake-inspector.css";

export function EarthquakeInspector({
  headline,
  stats,
  options,
  discovery,
  filters,
  timeline,
  query,
  clockBins,
  regionalResults,
  nearby,
  list,
}: {
  options: ReactNode;
  discovery: ReactNode;
  stats: FeedSnapshot["stats"];
  headline: ComponentProps<typeof EarthquakeHeadline>;
  filters: ReactNode;
  timeline: ReactNode;
  query: { value: string; change: (value: string) => void; pickFirst: () => void };
  clockBins: ComponentProps<typeof Dial>["counts"];
  regionalResults: ReactNode;
  nearby: ReactNode;
  list: ComponentProps<typeof EventList>;
}) {
  const [floating, setFloating] = useState(false);
  const tools = useRef<HTMLDetailsElement>(null);
  return (
    <section className="earthquake-inspector" aria-label="Earthquake activity">
      <div className="time-headline">
        <EarthquakeHeadline {...headline} />
        <TimelineDock onOpenChange={setFloating}>{floating && timeline}</TimelineDock>
      </div>
      <EventList
        {...list}
        onClearFilters={() => {
          if (tools.current) tools.current.open = true;
          list.onClearFilters();
        }}
      />
      {nearby && (
        <details className="q-secondary q-nearby" data-restore-focus>
          <summary>
            Nearby earthquakes <span className="q-distance">Within 500 km</span>
          </summary>
          {nearby}
        </details>
      )}
      <details ref={tools} id="earthquake-controls" className="q-secondary" data-restore-focus>
        <summary>Timeline and controls</summary>
        <div className="q-other-contents">
          <div data-rail="legend">{filters}</div>

          {!floating && timeline}

          <div data-rail="when">
            <div role="search" className="mb-1.5 flex flex-col gap-1 xl:flex-row xl:items-baseline xl:gap-2">
              <label htmlFor="find" className="label shrink-0">
                Find earthquake reports
              </label>
              <input
                id="find"
                type="text"
                value={query.value}
                onChange={(e) => query.change(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  query.pickFirst();
                }}
                placeholder="a region or a place"
                autoComplete="off"
                spellCheck={false}
                className="min-w-0 flex-1 border border-hairline bg-transparent px-1.5 py-1
                  text-[12px] text-ink placeholder:text-faint"
              />
            </div>
            <details>
              <summary className="disclose text-[11px] text-faint hover:text-dim">Time of day</summary>
              <Dial counts={clockBins} />
            </details>
          </div>

          {query.value && regionalResults}
          {options}
          {discovery}
          <details className="layer-sources">
            <summary>Report totals</summary>
            <dl>
              {[
                ["Earthquakes before filters", stats.quakes],
                ["Reported by both agencies", stats.corroborated],
                ["Reports revised", stats.revised],
                ["USGS readings", stats.readings.usgs],
                ["EMSC readings", stats.readings.emsc],
              ].map(([label, count]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{count.toLocaleString("en-GB")}</dd>
                </div>
              ))}
            </dl>
          </details>
          <AnnounceEarthquakes
            announceAbove={list.announceAbove}
            onAnnounceAboveChange={list.onAnnounceAboveChange}
          />
        </div>
      </details>
    </section>
  );
}
