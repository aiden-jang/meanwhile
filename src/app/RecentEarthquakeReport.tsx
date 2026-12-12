import type { ReactNode } from "react";
import type { Quake, Reading } from "../data/types";
import { ago, coordinates, place, SOURCE_NAMES } from "./format";
import { reportForQuake } from "./visitor/hazardReport";
import { SaveReport } from "./visitor/SaveReport";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const km = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

function depthLabel(reading: Reading): string {
  const value = reading.depthKm;
  if (!Number.isFinite(value)) return "Depth not reported";
  return value < 0 ? `Depth ${km.format(value)} km` : `${km.format(value)} km deep`;
}

function OriginTime({ at }: { at: number }) {
  const iso = new Date(at).toISOString();
  return (
    <time dateTime={iso}>
      {day.format(at)} · {iso.slice(11, 19)} UTC
    </time>
  );
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="q-fact">
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function ReportIcon({ name }: { name: "filter" | "more" | "report" }) {
  const paths = {
    filter: "M2.5 5h5m4 0h2M2.5 11h2m4 0h5M7.5 3v4m1 2v4",
    more: "m3 6 5 5 5-5",
    report: "m6 3 5 5-5 5",
  };
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function RecentEarthquakeReport({
  quake,
  now,
  archived,
  selected,
  tabbable,
  onFocus,
  onSelect,
  onOpenDetails,
}: {
  quake: Quake;
  now: number;
  archived: boolean;
  selected: boolean;
  tabbable: boolean;
  onFocus: () => void;
  onSelect: () => void;
  onOpenDetails: () => void;
}) {
  const { primary, readings } = quake;
  const location = place(primary.place).trim() || "Unnamed epicentre";
  const [, offset, locality] = /^(\d+(?:\.\d+)?\s*km\s+[NSEW]{1,3})\s+of\s+(.+)$/i.exec(location) ?? [];
  const age = ago(primary.time, now, archived);
  const magnitude = primary.magnitude.toFixed(1);
  const scale = primary.scale === "unknown" || !primary.scale ? "Mag." : primary.scale;
  const sources = readings.map((r) => SOURCE_NAMES[r.source]).join(" + ");
  const info = [sources, depthLabel(primary), readings.some((r) => r.revision) ? "revised" : null]
    .filter(Boolean)
    .join(" · ");
  const id = `recent-reading-${quake.key}`;

  return (
    <li className="q-item">
      <button
        type="button"
        className="q-report"
        tabIndex={tabbable ? 0 : -1}
        aria-current={selected || undefined}
        aria-expanded={selected}
        aria-controls={selected ? id : undefined}
        aria-describedby={`${id}-context`}
        onFocus={onFocus}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          onSelect();
        }}
      >
        <span className="q-magnitude">
          <strong>{magnitude}</strong>
          <small className="q-scale">{scale}</small>
        </span>
        <span className="q-body">
          <span className="q-place">{locality ?? location}</span>
          <span className="q-row-meta">
            {offset && `${offset} · `}
            {info}
          </span>
        </span>
        <span className="q-trailing">
          <span className="q-age">{age.replace(/ minutes?/, " min").replace(/ hours?/, " hr")}</span>
          <ReportIcon name="report" />
        </span>
      </button>
      <span hidden id={`${id}-context`}>
        {offset && `${location}. `}
        {primary.kind} · {coordinates(primary)}
      </span>
      {selected && (
        <div id={id} className="q-expansion">
          <dl className="q-facts">
            {offset && <Fact name="Reported location">{location}</Fact>}
            <Fact name="Origin time">
              <OriginTime at={primary.time} />
            </Fact>
            <Fact name="Epicentre">
              {Math.abs(primary.lat).toFixed(2)}°{primary.lat < 0 ? "S" : "N"} ·{" "}
              {Math.abs(primary.lon).toFixed(2)}°{primary.lon < 0 ? "W" : "E"}
            </Fact>
            {primary.kind !== "earthquake" && <Fact name="Event type">{primary.kind}</Fact>}
            {readings.map((r) => (
              <Fact key={r.source} name={`${SOURCE_NAMES[r.source]} reading`}>
                {r.scale === "unknown" || !r.scale
                  ? `M ${r.magnitude.toFixed(1)} (scale not reported)`
                  : `${r.scale} ${r.magnitude.toFixed(1)}`}{" "}
                · {depthLabel(r)}
                {readings.length > 1 && (
                  <>
                    {" "}
                    · <OriginTime at={r.time} />
                  </>
                )}
              </Fact>
            ))}
          </dl>
          <SaveReport report={reportForQuake(quake)}>
            <button
              type="button"
              className="q-full-report"
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true });
                onOpenDetails();
              }}
            >
              Open full report
            </button>
          </SaveReport>
        </div>
      )}
    </li>
  );
}
