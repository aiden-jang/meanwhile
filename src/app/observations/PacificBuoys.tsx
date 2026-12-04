import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { tsunami } from "../../sources/observations/archive";
import { HOUR, MINUTE } from "../../sources/observations/common";
import { dartReading, tsunamiBuoys, tsunamiEpoch } from "../../sources/observations/tsunamiRecord";
import { chileTsunami } from "../journeys/coastRoute";
import { ExperienceEnding } from "../journeys/ExperienceEnding";
import { useNarrow } from "../useNarrow";
import { useObservatoryEscape } from "../useObservatoryEscape";
import { DartTrace, timeUTC } from "./DartTrace";
import { FrameComparison } from "./FrameComparison";
import { useStorySession, ShareMoment } from "./StorySession";
import { StoryProjection } from "./StoryProjection";
import { useObservationData, useObservationImage } from "./useObservationData";
import type { ObservationView } from "./types";
import "./field-chapter.css";
import "./pacific-buoys.css";

const last = tsunamiEpoch + 24 * HOUR;
const target = { lon: -101, lat: 6, zoom: 1.22 };
const phoneTarget = { lon: -102, lat: -3, zoom: 1.02 };
const phoneMapTarget = { lon: -100, lat: -12, zoom: 0.78 };
const marks = [
  { ...chileTsunami, size: 13, color: 0xf4bd8b },
  ...tsunamiBuoys.map((buoy) => ({ lon: buoy.lon, lat: buoy.lat, size: 10, color: 0x9bdddf })),
];
const arrive = () => {};
const sites = ["Peru", "Panama", "Oregon"];

export default function PacificBuoys({
  map,
  onMap,
  onView,
  onClose,
  closeLabel,
}: {
  map: boolean;
  onMap: (next: boolean) => void;
  onView: (view: ObservationView) => void;
  onClose: () => void;
  closeLabel: string;
}) {
  const { initial, remember } = useStorySession();
  const [station, setStation] = useState(tsunamiBuoys.findIndex((b) => b.id === initial?.choice));
  const buoy = tsunamiBuoys[Math.max(0, station)]!;
  const [at, setAt] = useState(Math.min(last, Math.max(tsunamiEpoch, initial?.at ?? buoy.arrivalAt)));
  const [playing, setPlaying] = useState(false);
  const [readyMap, setReadyMap] = useState<boolean>();
  const phone = useNarrow();
  const { data } = useObservationData(tsunami, tsunamiBuoys[0]!.id);
  const hour = Math.min(24, Math.floor((at - tsunamiEpoch) / HOUR));
  const frame = data?.frames[hour];
  const urls = useMemo(() => data?.frames.flatMap((f) => (f.raster ? [f.raster.url] : [])), [data]);
  const { element, status, retry } = useObservationImage(frame?.raster?.url, "chile-2010", urls);
  const sample = dartReading(buoy, at);
  const back = useRef<HTMLButtonElement>(null);
  const comparisonFrame = useMemo(() => ({ map, onReady: () => setReadyMap(map) }), [map]);
  useLayoutEffect(() => {
    back.current?.focus({ preventScroll: true });
  }, []);
  useObservatoryEscape(onClose);
  useLayoutEffect(() => {
    onView({
      kind: "observation",
      cameraKey: "dart-archive",
      surfaceKey: "dart-archive",
      target: phone ? (map ? phoneMapTarget : phoneTarget) : target,
      image: status === "ready" ? element : null,
      comparisonFrame,
      arrive,
      showPlateBoundaries: false,
      frame: { at, marks, ...(status === "ready" && frame?.raster ? { raster: frame.raster } : {}) },
    });
    remember?.({ at, choice: buoy.id, map });
  }, [onView, phone, element, status, comparisonFrame, at, frame, remember, buoy, map]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setAt((value) => Math.min(last, value + 10 * MINUTE)), 130);
    const stop = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener("visibilitychange", stop);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [playing]);
  useEffect(() => {
    if (at >= last) setPlaying(false);
  }, [at]);
  function seek(time: number) {
    setPlaying(false);
    setAt(time);
  }
  function select(index: number) {
    setPlaying(false);
    setStation(index);
  }
  const value = sample ? (sample[1] > 0 ? "+" : "") + sample[1].toFixed(3) : "—";
  const record = (
    <details className="dart-sources">
      <summary>Record &amp; sources</summary>
      <div>
        <p>
          27–28 February 2010. DART buoys measured changes in sea level after the tide was removed. Gaps in
          the trace mark intervals longer than five minutes.
        </p>
        <p>
          The front shows an illustrative model of first arrival using NOAA ETOPO bathymetry, in hourly steps.
          The buoy and model have separate clocks.
        </p>
        <a href="https://nctr.pmel.noaa.gov/chile20100227/" target="_blank" rel="noreferrer">
          NOAA tsunami research ↗
        </a>
        {data && (
          <FrameComparison
            frames={data.frames}
            index={hour}
            select={(index) => seek(tsunamiEpoch + index * HOUR)}
          />
        )}
        <ShareMoment />
        <ExperienceEnding />
      </div>
    </details>
  );
  return (
    <section
      className="dart-study"
      data-field-study="tsunami"
      data-ready={readyMap === map || undefined}
      aria-label="Tsunami Arrival"
    >
      <div className="dart-tools">
        <button ref={back} onClick={onClose} type="button">
          <span aria-hidden="true">←</span> {closeLabel}
        </button>
        <StoryProjection map={map} onMap={onMap} />
      </div>
      <header className="dart-title">
        <h2>Tsunami Arrival</h2>
        <p>
          Central Chile <span>·</span> 27 Feb 2010
        </p>
      </header>
      <div className="dart-sites">
        <div
          className="dart-origin"
          data-observation-anchor=""
          data-compact-anchor=""
          data-lat={chileTsunami.lat}
          data-lon={chileTsunami.lon}
        >
          <i />
          Central Chile
        </div>
        {tsunamiBuoys.map((site, index) => (
          <button
            key={site.id}
            type="button"
            className="dart-site"
            aria-pressed={buoy.id === site.id}
            aria-label={"Inspect " + site.name + " buoy"}
            data-observation-anchor=""
            data-compact-anchor=""
            data-priority-anchor={buoy.id === site.id ? "" : undefined}
            data-site={site.id}
            data-lat={site.lat}
            data-lon={site.lon}
            onClick={() => select(index)}
          >
            <i />
            <span>{sites[index]}</span>
          </button>
        ))}
      </div>
      <div className="dart-deck">
        <div className="dart-stations" role="group" aria-label="Measurement buoy">
          {sites.map((site, index) => (
            <button
              key={site}
              type="button"
              aria-pressed={index === Math.max(0, station)}
              onClick={() => select(index)}
            >
              {site}
            </button>
          ))}
        </div>
        <div className="dart-readout">
          <div>
            <h3>{buoy.name}</h3>
            <small>
              DART {buoy.id} · {sample ? timeUTC(sample[0]) : "No nearby sample"}
            </small>
          </div>
          <output aria-label="Measured water-level change">
            <b>Water-level change</b>
            {value}
            <small> m</small>
          </output>
        </div>
        <DartTrace buoy={buoy} at={at} sample={sample} seek={seek} />
        <div className="dart-axis">
          <span>0 h</span>
          <button type="button" onClick={() => seek(buoy.arrivalAt)}>
            Modeled arrival · {buoy.firstModelHour} h
          </button>
          <span>24 h</span>
        </div>
        <div className="dart-foot">
          <button
            type="button"
            onClick={() => {
              if (at === last) setAt(tsunamiEpoch);
              setPlaying(!playing);
            }}
          >
            {playing ? "Pause" : "Play"}
          </button>
          <span>
            {status === "failed" ? (
              <button type="button" onClick={retry}>
                Retry modeled front
              </button>
            ) : frame && status === "ready" ? (
              "Modeled front · +" + hour + " h"
            ) : (
              "Loading modeled front…"
            )}
          </span>
          {record}
        </div>
      </div>
    </section>
  );
}
