import { useMemo } from "react";
import { auroraAt, type Aurora } from "../../sources/aurora";
import type { AuroraRun } from "../../sources/auroraRoute";
import "./aurora-transect.css";

export function latitude(value: number) {
  return `${Math.abs(value)}°${value < 0 ? "S" : "N"}`;
}

function longitude(value: number) {
  const east = ((value + 540) % 360) - 180;
  return `${Math.abs(east)}°${east < 0 ? "W" : "E"}`;
}

function section(forecast: Aurora, route: AuroraRun["route"]) {
  const center = Math.abs(route.focus.lat);
  const start = Math.max(42, Math.min(68, center - 10));
  return Array.from({ length: 23 }, (_, i) => {
    const lat = (start + i) * route.hemisphere;
    return { lat, chance: auroraAt(forecast, route.focus.lon, lat) };
  });
}

export function selectedChance(run: AuroraRun) {
  return auroraAt(run.forecast, run.route.focus.lon, run.probe ?? run.route.focus.lat);
}

export function AuroraTransect({ run, select }: { run: AuroraRun; select?: (latitude: number) => void }) {
  const points = section(run.forecast, run.route);
  const selected = run.probe ?? run.route.focus.lat;
  const index = points.findIndex((point) => point.lat === selected);
  const max = Math.max(10, ...points.map((p) => p.chance));
  const x = (i: number) => 4 + (292 * i) / (points.length - 1);
  const y = (chance: number) => 54 - (chance * 45) / max;
  const line = points.map(({ chance }, i) => `${i ? "L" : "M"} ${x(i)} ${y(chance)}`).join(" ");
  return (
    <div className="aurora-transect" data-interactive={!!select}>
      <div className="aurora-transect-label">
        <span>{run.route.hemisphere > 0 ? "Northern oval" : "Southern oval"}</span>
        <span>{longitude(run.route.focus.lon)} meridian</span>
      </div>
      <div className="aurora-transect-plot">
        <svg viewBox="0 0 300 62" preserveAspectRatio="none" aria-hidden="true">
          <path className="aurora-transect-baseline" d="M 4 54 H 296" />
          <path className="aurora-transect-fill" d={line + " L 296 54 L 4 54 Z"} />
          <path className="aurora-transect-line" d={line} />
          {index >= 0 && (
            <g>
              <line className="aurora-transect-cursor" x1={x(index)} x2={x(index)} y1="3" y2="60" />
              <circle cx={x(index)} cy={y(points[index]!.chance)} r="3" />
            </g>
          )}
        </svg>
        {select && (
          <input
            type="range"
            aria-label="Trace the auroral oval"
            aria-valuetext={`${latitude(selected)}, ${selectedChance(run)} percent modeled probability`}
            min="0"
            max={points.length - 1}
            value={index}
            onChange={(e) => select(points[Number(e.currentTarget.value)]!.lat)}
          />
        )}
      </div>
      <div className="aurora-transect-axis">
        <span>{latitude(points[0]!.lat)}</span>
        <span>{latitude(points.at(-1)!.lat)}</span>
      </div>
      {select && (
        <div className="aurora-transect-reading">
          <strong>{selectedChance(run)}%</strong>
          <span>
            modeled probability
            <br />
            at {latitude(selected)}
          </span>
        </div>
      )}
    </div>
  );
}

export function AuroraSurveyAnchors({ run }: { run: AuroraRun }) {
  const crest = useMemo(() => {
    const points = [];
    for (let offset = -64; offset <= 64; offset += 2) {
      const point = run.route.oval[(run.route.focus.lon + offset + 360) % 360];
      points.push(point ? [point.lon, point.lat] : null);
    }
    return JSON.stringify(points);
  }, [run.route]);
  const cells = useMemo(
    () => JSON.stringify(section(run.forecast, run.route).map((point) => [run.route.focus.lon, point.lat])),
    [run.route, run.forecast],
  );
  return (
    <>
      <svg className="aurora-world-section" aria-hidden="true">
        <path data-aurora-path={crest} className="aurora-world-crest" pathLength="1" />
        <path data-aurora-path={cells} className="aurora-world-meridian" />
      </svg>
      <span
        className="aurora-survey-pin"
        data-aurora-probe=""
        data-priority-anchor=""
        data-compact-anchor=""
        data-observation-anchor=""
        data-lon={run.route.focus.lon}
        data-lat={run.probe!}
      >
        <b>{latitude(run.probe!)}</b> {selectedChance(run)}%
      </span>
    </>
  );
}

export function forecastStamp(aurora: Aurora) {
  return new Date(aurora.forecastAt).toISOString().slice(11, 16) + " UTC";
}
