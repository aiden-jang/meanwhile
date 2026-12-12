import type { MouseEventHandler, RefObject } from "react";
import { useNarrow } from "../useNarrow";
import { StoryOnward } from "../continuity/StoryOnward";
import { ShareMoment } from "../observations/StorySession";
import type { StoryMoment } from "../observations/storyMoment";
import { SaveVisit } from "../visitor/VisitShelf";
import { deepestPressure, formatReading, profileLine, profilePoint, source } from "./aloha";
import { castAt, pacificTitle } from "./pacificMoment";

const castDate = new Date(castAt);
const castDay = castDate.toISOString().slice(0, 10);
const longCastDate = castDate.toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });
const shortCastDate = castDate.toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" });

export function PacificTitle({ under, profile }: { under: boolean; profile: boolean }) {
  const narrow = useNarrow();
  return (
    <div className="pacific-title cinema-hero">
      <p className="pacific-caption cinema-kicker">
        {under ? (
          <>
            {profile ? "North Pacific" : "Station ALOHA"} <span>·</span>{" "}
            <time dateTime={castDay}>{narrow ? shortCastDate : longCastDate}</time>
          </>
        ) : (
          "22°45′ N, 158° W"
        )}
      </p>
      <h2 className="cinema-title">{profile ? "Station ALOHA" : pacificTitle}</h2>
    </div>
  );
}

export function PacificSources() {
  return (
    <>
      <p>
        The Hawaiʻi Ocean Time-series cast at Station ALOHA on 19 December 2024 measured pressure and
        temperature. Depth is estimated from pressure. The water, light and instrument size are illustrative.
      </p>
      <p>
        <a href={source} target="_blank" rel="noreferrer">
          University of Hawaiʻi cast data
        </a>
      </p>
      <p>
        <a
          href="https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa"
          target="_blank"
          rel="noreferrer"
        >
          GEBCO seafloor relief
        </a>
      </p>
    </>
  );
}

export function PacificSample({ depth, temperature }: { depth: string; temperature: string }) {
  return (
    <dl className="pacific-metrics">
      <div>
        <dt>Estimated depth</dt>
        <dd>
          {depth} <small>m</small>
        </dd>
      </div>
      <div>
        <dt>Water temperature</dt>
        <dd>
          {temperature} <small>°C</small>
        </dd>
      </div>
    </dl>
  );
}

function Profile({ reading }: { reading: number[] }) {
  const [pressure, temperature] = reading;
  const [x, y] = profilePoint(pressure, temperature);
  return (
    <div className="pacific-graph">
      <p>
        Water temperature <span>°C</span>
      </p>
      <div className="pacific-plot">
        <svg
          viewBox="0 0 335 186"
          role="img"
          aria-label={`Water cools as the cast descends. Selected temperature ${temperature.toFixed(2)} °C at ${formatReading.format(pressure)} decibars.`}
        >
          <defs>
            <linearGradient id="pacific-trace" x2="0" y2="1">
              <stop stopColor="#6ce2ed" stopOpacity=".4" />
              <stop offset="1" stopColor="#6ce2ed" stopOpacity=".02" />
            </linearGradient>
          </defs>
          {[0, 10, 20].map((tick) => {
            const height = profilePoint(0, tick)[1];
            return (
              <g key={tick}>
                <path d={`M35 ${height}h280`} stroke="#ffffff38" strokeDasharray="3 4" />
                <text x="24" y={height + 4} textAnchor="end">
                  {tick}°
                </text>
              </g>
            );
          })}
          {[0, 1200, 2400, 3600, deepestPressure].map((tick) => (
            <text key={tick} x={profilePoint(tick, 0)[0]} y="179" textAnchor="middle">
              {formatReading.format(tick)}
            </text>
          ))}
          <polygon points={`35,156 ${profileLine} 315,156`} fill="url(#pacific-trace)" />
          <polyline points={profileLine} fill="none" stroke="#8fdfed" strokeWidth="2" />
          <path d={`M${x} 10v146`} stroke="#ffd7a0" strokeDasharray="4 3" />
          <circle cx={x} cy={y} r="5" fill="#ffd7a0" stroke="#092135" strokeWidth="2" />
        </svg>
      </div>
      <p>
        Pressure · dbar <span>{formatReading.format(pressure)} dbar</span>
      </p>
    </div>
  );
}

export function PacificProfile({
  reading,
  depth,
  close,
  onClose,
  onSurface,
  current,
}: {
  reading: number[];
  depth: string;
  close: RefObject<HTMLButtonElement>;
  onClose: () => void;
  onSurface: MouseEventHandler<HTMLButtonElement>;
  current: () => StoryMoment | undefined;
}) {
  return (
    <section className="pacific-profile" aria-label="Station ALOHA" data-descent-reading="">
      <button
        ref={close}
        type="button"
        aria-expanded="true"
        aria-label="Close reading · Recorded profile"
        onClick={onClose}
      >
        Recorded profile
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="m4 7 6 6 6-6" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </button>
      <PacificSample depth={depth} temperature={reading[1].toFixed(2)} />
      <Profile reading={reading} />
      <div className="pacific-profile-actions">
        <StoryOnward id="surface-at-aloha" label="Surface at Station ALOHA" onClick={onSurface} />
        <SaveVisit />
        <ShareMoment current={current} label="Share reading" />
      </div>
    </section>
  );
}
