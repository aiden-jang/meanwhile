import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { nearest } from "../../sources/observations/common";
import type { ObservationFrame } from "../observations/types";
import {
  chartLeft,
  chartRight,
  forecastTime,
  localWindReading,
  sampleLocalWind,
  windPlot,
  type LocalWindSample,
} from "./localForecast";
import "./local-wind-forecast.css";

function WindChart({
  samples,
  index,
  onSelect,
}: {
  samples: readonly LocalWindSample[];
  index: number;
  onSelect: (index: number) => void;
}) {
  const chart = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const [width, setWidth] = useState(290);
  const drag = useRef<{ id: number; x: number; y: number; scrubbing: boolean } | null>(null);
  useLayoutEffect(() => {
    const element = chart.current!;
    const measure = () => {
      if (element.clientWidth > 0) setWidth(element.clientWidth);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);
  const plot = useMemo(() => windPlot(samples, width), [samples, width]);
  if (!plot) return null;
  const selected = samples[index]!;
  const dot = plot.dots[index]!;
  const { direction, speed } = localWindReading(selected.wind);
  const spokenSpeed =
    selected.wind === null
      ? "No local sample"
      : `${direction ? speed : "Below 0.5"} metres per second` + (direction ? `, toward ${direction}` : "");

  function seek(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const fraction =
      (((event.clientX - bounds.left) * width) / bounds.width - chartLeft) / (width - chartLeft - chartRight);
    const first = samples[0]!.at;
    const at = first + fraction * (samples.at(-1)!.at - first);
    const found = nearest(samples, at, (s) => s.at);
    if (found) onSelect(samples.indexOf(found));
  }
  function down(event: PointerEvent<HTMLDivElement>) {
    if (samples.length === 1 || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    const scrubbing = event.pointerType !== "touch";
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, scrubbing };
    event.currentTarget.setPointerCapture(event.pointerId);
    slider.current?.focus({ preventScroll: true });
    if (scrubbing) seek(event);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    if (!active.scrubbing) {
      const dx = Math.abs(event.clientX - active.x),
        dy = Math.abs(event.clientY - active.y);
      if (Math.max(dx, dy) < 5) return;
      if (dy > dx) {
        drag.current = null;
        return;
      }
      active.scrubbing = true;
    }
    seek(event);
  }
  function clearDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === event.pointerId) drag.current = null;
  }
  function up(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    seek(event);
    drag.current = null;
  }
  return (
    <div
      ref={chart}
      className="wind-study-chart"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={clearDrag}
      onLostPointerCapture={clearDrag}
    >
      <svg className="wind-study-plot" viewBox={`0 0 ${width} 110`} aria-hidden="true" focusable="false">
        {plot.ticks.map((tick) => (
          <g key={tick.label}>
            <line x1={chartLeft} x2={width - chartRight} y1={tick.y} y2={tick.y} className="wind-rule" />
            <text x={chartLeft - 6} y={tick.y + 3} textAnchor="end" className="wind-scale">
              {tick.label}
            </text>
          </g>
        ))}
        <line x1={dot.x} x2={dot.x} y1="8" y2="79" className="wind-guide" />
        <path d={plot.path} fill="none" className="wind-line" />
        {plot.dots.map(
          ({ at, x, y }) => y !== null && <circle key={at} cx={x} cy={y} r="2.2" className="wind-sample" />,
        )}
        {dot.y !== null && <circle cx={dot.x} cy={dot.y} r="4.5" className="wind-marker" />}
        {plot.times.map((t) => (
          <text key={t.x} x={t.x} y="96" textAnchor={t.anchor} className="wind-axis">
            {t.label}
          </text>
        ))}
      </svg>
      {samples.length > 1 && (
        <input
          ref={slider}
          className="wind-study-scrub"
          type="range"
          min={0}
          max={samples.length - 1}
          step={1}
          value={index}
          aria-label="Surface wind time"
          aria-valuetext={`${forecastTime(selected.at)} UTC, ${spokenSpeed}`}
          onChange={(event) => onSelect(event.currentTarget.valueAsNumber)}
        />
      )}
    </div>
  );
}

export function LocalWindForecast({
  point,
  frames,
  index,
  onSelect,
  fallback,
}: {
  point: { lon: number; lat: number };
  frames: readonly ObservationFrame[];
  index: number;
  onSelect: (index: number) => void;
  fallback?: ReactNode;
}) {
  const { lon, lat } = point;
  const samples = useMemo(() => sampleLocalWind(frames, lon, lat), [frames, lon, lat]);
  const selected = samples[index];
  if (!selected || !samples.every(({ at }, i) => Number.isFinite(at) && (i === 0 || at > samples[i - 1]!.at)))
    return <>{fallback}</>;
  if (!samples.some(({ wind }) => wind !== null))
    return (
      <>
        {frames.some(({ windGrid }) => windGrid !== undefined) && (
          <p>No local wind sample at this location.</p>
        )}
        {fallback}
      </>
    );
  const { speed, direction, degrees } = localWindReading(selected.wind);
  return (
    <section className="wind-study" aria-label="Local surface wind forecast at view center">
      <header className="wind-study-heading">
        <h3>Wind at view center</h3>
        <span className="wind-study-coords">
          {Math.abs(lat).toFixed(2)}°{lat < 0 ? "S" : "N"} · {Math.abs(lon).toFixed(2)}°{lon < 0 ? "W" : "E"}
        </span>
      </header>
      <div className="wind-study-reading">
        <div>
          <div className="wind-study-quantity">
            <strong className="wind-study-speed">{speed}</strong>
            <span className="wind-study-unit">{selected.wind ? "m/s" : "No local sample"}</span>
          </div>
          <time className="wind-study-time" dateTime={new Date(selected.at).toISOString()}>
            {forecastTime(selected.at)} UTC
          </time>
        </div>
        {direction && (
          <div className="wind-study-dir">
            <svg className="wind-study-compass" viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" opacity=".38" />
              <path d="M24 4v4M24 40v4M4 24h4m32 0h4" stroke="currentColor" />
              <g transform={`rotate(${degrees} 24 24)`}>
                <path
                  d="M24 35V13m-5 6 5-7 5 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
            <span className="wind-study-heading-label">
              toward <strong>{direction}</strong>
            </span>
          </div>
        )}
      </div>
      <WindChart samples={samples} index={index} onSelect={onSelect} />
    </section>
  );
}
