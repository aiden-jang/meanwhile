import type { MouseEventHandler, RefObject } from "react";
import { useNarrow } from "../useNarrow";
import { StoryOnward } from "../continuity/StoryOnward";
import { ShareMoment } from "../observations/StorySession";
import type { StoryMoment } from "../observations/storyMoment";
import { SaveVisit } from "../visitor/VisitShelf";
import {
  clamp,
  depthAtPressure,
  deepestPressure,
  formatReading,
  profileLine,
  profilePoint,
  source,
} from "./aloha";
import { castAt, pacificTitle, underwaterStart } from "./pacificMoment";
import { argo, comparison, positionAt, atlanticBottom } from "./oceanSamples";

import { nearestSample } from "../float/floatPlayback";
import { ARGO_DOI } from "../../sources/argo";

const castDate = new Date(castAt);
const castDay = castDate.toISOString().slice(0, 10);
const longCastDate = castDate.toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });
const shortCastDate = castDate.toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" });

const gap = comparison(1000).gap;
const shallow = comparison(90);
const argoDay = new Date(argo.at).toISOString().slice(0, 10);
function chapter(position: number, meters: number, atlantic: boolean, crossing: boolean) {
  if (crossing)
    return [
      "Across two oceans",
      atlantic ? "Follow the same depth to the Pacific." : "Follow the same depth to the North Atlantic.",
    ];
  if (position < 290)
    return atlantic
      ? ["North Atlantic", "Off southern Greenland, one Argo float rises through the water."]
      : [pacificTitle, "Follow a sampling instrument down through nearly five kilometres of water."];
  if (position < underwaterStart)
    return atlantic
      ? ["North Atlantic", "Descend to the float. The Pacific reading travels with you."]
      : ["At the waterline", "Lower the sampler. How far down does the warmth of the sun reach?"];
  if (meters < 200)
    return atlantic
      ? [
          "A colder sea",
          `At 90 m, the float read ${shallow.atlantic.toFixed(2)} °C. The Pacific sampler recorded ${shallow.pacific.toFixed(2)} °C.`,
        ]
      : ["Sunlit water", "Watch the temperature as you lower the sampler through the first 400 metres."];
  if (meters >= 980 && meters <= 1020)
    return [
      "A kilometre down",
      `At 90 m, the Pacific and Atlantic readings differ by ${Math.round(Number(shallow.gap))} °C. Near 1 km, the gap is just ${gap} °C.`,
    ];
  if (meters < 980)
    return [
      "Light fades",
      atlantic
        ? "Compare the two readings at one kilometre."
        : "Near 360 m, the sampler recorded its first temperature below 10 °C.",
    ];
  if (atlantic) return ["Deep in the Atlantic", "Follow the float back toward daylight."];
  if (meters > 3500)
    return ["Above the seafloor", "The deepest sample in this cast was taken nearly 4.8 km below the waves."];
  return ["Into the dark", "The water has cooled by more than 20 °C since the surface."];
}
export function PacificTitle({
  position,
  profile,
  atlantic,
  meters,
  crossing,
}: {
  position: number;
  profile: boolean;
  atlantic: boolean;
  meters: number;
  crossing: boolean;
}) {
  const narrow = useNarrow();
  const [title, detail] = chapter(position, meters, atlantic, crossing);
  return (
    <div className="pacific-title cinema-hero">
      <p className="pacific-caption cinema-kicker">
        {crossing ? (
          atlantic ? (
            "Argo 6901932 → Station ALOHA"
          ) : (
            "Station ALOHA → Argo 6901932"
          )
        ) : (
          <>
            {atlantic ? "Argo " + argo.wmo : "Station ALOHA"} <span>·</span>{" "}
            <time dateTime={atlantic ? argoDay : castDay}>
              {atlantic ? "20 October 2026" : narrow ? shortCastDate : longCastDate}
            </time>
          </>
        )}
      </p>
      <h2 key={title} className="cinema-title">
        {profile ? (atlantic ? "North Atlantic" : "Station ALOHA") : title}
      </h2>
      {!profile && (
        <p key={detail} className="ocean-caption">
          {detail}
        </p>
      )}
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
        The North Atlantic float, Argo 6901932, sampled a different place and date on 20 October 2026. The
        comparison uses the nearest recorded temperatures at equivalent estimated depths.
      </p>
      <p>
        <a href={ARGO_DOI} target="_blank" rel="noreferrer">
          Argo data
        </a>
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

const pairedTrace = argo.samples.map((s) => profilePoint(s.pressure, s.temperature).join(",")).join(" ");
function Profile({
  reading,
  atlantic,
  onSeek,
  meters,
}: {
  reading: number[];
  atlantic: boolean;
  onSeek: (position: number) => void;
  meters: number;
}) {
  function inspect(event: import("react").PointerEvent<SVGSVGElement>) {
    const graph = event.currentTarget;
    const matrix = graph.getScreenCTM();
    if (!matrix) return;
    const x = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()).x;
    const fraction = clamp((x - 35) / 280);
    onSeek(positionAt(depthAtPressure(fraction * deepestPressure), atlantic));
  }

  const [pressure, temperature] = reading;
  const [x, y] = profilePoint(pressure, temperature);
  return (
    <div className="pacific-graph">
      <p>
        <span>Pacific · °C</span> <span className="argo-legend">Atlantic · °C</span>
      </p>
      <div className="pacific-plot">
        <svg
          onPointerDown={(e) => {
            if (e.button === 0) {
              e.currentTarget.setPointerCapture(e.pointerId);
              inspect(e);
            }
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) inspect(e);
          }}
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
          <polyline points={profileLine} fill="none" stroke="#ffdaaa" strokeWidth="2" />
          <polyline points={pairedTrace} fill="none" stroke="#8fdfed" strokeWidth="2" />
          <path d={`M${x} 10v146`} stroke="#ffd7a0" strokeDasharray="4 3" />
          <circle cx={x} cy={y} r="5" fill="#ffd7a0" stroke="#092135" strokeWidth="2" />
        </svg>
      </div>
      <p>
        <span>
          {meters >= 3 && meters <= atlanticBottom
            ? (atlantic
                ? "Pacific " + comparison(meters).pacific.toFixed(2)
                : "Atlantic " + comparison(Math.round(meters / 10) * 10).atlantic.toFixed(2)) + " °C"
            : "Pressure · dbar"}
        </span>{" "}
        {atlantic && (
          <a
            className="float-recording"
            href={`/#v=observe&story=float&choice=recorded/${argo.id}&chapter=${nearestSample(argo.samples, meters)}`}
          >
            Float Dive ↗
          </a>
        )}
        <span>{formatReading.format(pressure)} dbar</span>
      </p>
    </div>
  );
}

export function PacificProfile({
  atlantic,
  meters,
  onCompare,
  onSeek,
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
  atlantic: boolean;
  meters: number;
  onCompare: () => void;
  onSeek: (position: number) => void;
  onClose: () => void;
  onSurface: MouseEventHandler<HTMLButtonElement>;
  current: () => StoryMoment | undefined;
}) {
  return (
    <section
      className="pacific-profile"
      aria-label={atlantic ? "North Atlantic" : "Station ALOHA"}
      data-descent-reading=""
    >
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
      <Profile reading={reading} atlantic={atlantic} onSeek={onSeek} meters={meters} />
      <div className="pacific-profile-actions">
        {atlantic ? (
          <StoryOnward id="return-to-pacific" label="Return to the Pacific" onClick={onCompare} />
        ) : (
          <StoryOnward id="surface-at-aloha" label="Surface at Station ALOHA" onClick={onSurface} />
        )}
        <SaveVisit />
        <ShareMoment current={current} label="Share reading" />
      </div>
    </section>
  );
}

export function PacificActions({
  surfaceVisible,
  atlantic,
  meters,
  returning,
  onSurface,
  onCompare,
  onOpen,
  button,
}: {
  surfaceVisible: boolean;
  atlantic: boolean;
  meters: number;
  returning: boolean;
  onSurface: MouseEventHandler<HTMLButtonElement>;
  onCompare: () => void;
  onOpen: () => void;
  button: RefObject<HTMLButtonElement>;
}) {
  return (
    <div className="pacific-reading-actions">
      {surfaceVisible ? (
        <button
          type="button"
          id="surface-from-deepest-sample"
          className="pacific-surface"
          aria-disabled={returning || undefined}
          onClick={onSurface}
        >
          Surface at Station ALOHA
        </button>
      ) : (
        <button type="button" disabled={returning} className="ocean-action" onClick={onCompare}>
          {atlantic
            ? "Return to the Pacific"
            : meters > atlanticBottom
              ? "Compare at 1 km"
              : "Compare in the Atlantic"}{" "}
          <span aria-hidden="true">→</span>
        </button>
      )}
      <button
        type="button"
        ref={button}
        className="pacific-profile-button"
        aria-expanded={false}
        onClick={onOpen}
      >
        Recorded profile
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="m4 13 6-6 6 6" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </button>
    </div>
  );
}
