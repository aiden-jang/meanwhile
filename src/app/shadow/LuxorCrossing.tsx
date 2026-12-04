import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { eclipseFrom, localEclipse } from "../../geo/eclipse2027";
import { useStorySession } from "../observations/StorySession";
import { StoryProjection } from "../observations/StoryProjection";
import type { StoryMoment } from "../observations/storyMoment";
import type { ObservationView } from "../observations/types";
import { useMedia } from "../useNarrow";
import { useObservatoryEscape } from "../useObservatoryEscape";
import { luxor, shadowAt, totalityPath, durationLabel } from "./path";
import { EclipseDisc } from "./EclipseDisc";
import { elementsSource } from "./pathData";
import "../observations/field-chapter.css";
import "./luxor.css";

const circumstances = localEclipse(luxor).visible!;
const [firstContact, lastContact] = circumstances.totality!;
const minute = 60_000;
const start = Math.round((firstContact - 18 * minute) / 1000) * 1000;
const end = Math.round((lastContact + 18 * minute) / 1000) * 1000;
const clip = (at: number) => Math.min(end, Math.max(start, at));
const fraction = (at: number) => (at - start) / (end - start);
const utc = (at: number) => new Date(at).toISOString().slice(11, 19);
const bounds = [16, 14, 52, 39] as const;
// The Terra swath gaps are transparent so the shared Earth surface shows through during the approach.
const raster = { url: "/shadow/egypt-modis-2025-02-10.webp", bounds, opacity: 1, feather: 0.24 };
const target = { lon: 32.9, lat: 26.4, zoom: 2.48 };
const desktopLens = { globe: 3.1, map: 6.7, approachSeconds: 1.1 };
const phoneLens = { globe: 5.3, map: 9.7, approachSeconds: 1.1 };
const settle = () => {};
const lunarContact = (firstContact + lastContact) / 2;
const railTicks = [start, firstContact, lastContact, end];

export function LuxorCrossing({
  initial,
  onView,
  onMap,
  onClose,
  closeLabel,
}: {
  initial: StoryMoment;
  onView: (view: ObservationView) => void;
  onMap: (map: boolean) => void;
  onClose: () => void;
  closeLabel: string;
}) {
  const { remember } = useStorySession();
  const [at, setTime] = useState(clip(initial.at ?? start));
  const [map, setMap] = useState(initial.map);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [registered, setRegistered] = useState<boolean>();
  const back = useRef<HTMLButtonElement>(null);
  const phone = useMedia("(max-width: 700px) and (orientation: portrait)");
  const frame = useMemo(() => eclipseFrom(at, luxor), [at]);
  const framing = useMemo(() => ({ map, onReady: () => setRegistered(map) }), [map]);
  useEffect(() => {
    const imagery = new Image();
    let active = true;
    imagery.src = raster.url;
    void imagery.decode().then(
      () => {
        if (active) setImage(imagery);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, []);
  useObservatoryEscape(onClose);
  useLayoutEffect(() => {
    back.current?.focus({ preventScroll: true });
  }, []);
  useLayoutEffect(() => onMap(map), [onMap, map]);
  useLayoutEffect(() => {
    onView({
      kind: "observation",
      cameraKey: "luxor-eclipse",
      surfaceKey: "luxor-eclipse",
      image,
      target,
      frame: { at, paths: totalityPath, ...(image ? { raster } : {}) },
      showPlateBoundaries: false,
      shadow: { point: shadowAt(at), pose: target, locator: false },
      lens: phone ? phoneLens : desktopLens,
      arrive: settle,
      comparisonFrame: framing,
      holdGeography: registered === map,
    });
    remember?.({ at, map, city: luxor.name, chapter: "luxor-track" });
  }, [at, image, phone, map, onView, framing, registered, remember]);
  const state = frame.total ? "Totality" : at < firstContact ? "Before totality" : "After totality";
  const coverage = frame.total ? "100" : Math.min(99.9, frame.cover * 100).toFixed(1);
  return (
    <section
      className="luxor-crossing"
      data-field-study="luxor-eclipse"
      data-total={frame.total || undefined}
      data-ready={registered === map || undefined}
      aria-label="Luxor eclipse crossing"
    >
      <div className="luxor-tools">
        <button className="luxor-back" type="button" onClick={onClose} ref={back}>
          <span aria-hidden="true">←</span> {closeLabel}
        </button>
        <StoryProjection map={map} onMap={setMap} />
      </div>
      <header className="luxor-title">
        <p>
          Shadow Chase <span> / </span> 02 Aug 2027
        </p>
        <h2>Over Luxor.</h2>
        <p className="luxor-subtitle">A total solar eclipse, predicted over Egypt.</p>
      </header>
      <div className="luxor-geography" aria-hidden="true">
        <div
          className="luxor-pin"
          data-observation-anchor=""
          data-compact-anchor=""
          data-anchor-radius="1.011"
          data-lat={luxor.lat}
          data-lon={luxor.lon}
        >
          <i />
          <span>Luxor</span>
        </div>
      </div>
      <div className="luxor-disc" aria-label={coverage + "% of the Sun covered over Luxor"}>
        <EclipseDisc frame={frame} />
        <span>{coverage}% covered</span>
      </div>
      <div className="luxor-control">
        <div className="luxor-reading">
          <strong>{state}</strong>
          <time dateTime={new Date(at).toISOString()}>{utc(at)} UTC</time>
        </div>
        <div
          className="luxor-track"
          style={
            {
              "--first": fraction(firstContact) * 100 + "%",
              "--last": fraction(lastContact) * 100 + "%",
              "--now": fraction(at) * 100 + "%",
            } as CSSProperties
          }
        >
          <div aria-hidden="true" className="luxor-strip" />
          <div aria-hidden="true" className="luxor-total-band" />
          {railTicks.map((tick) => (
            <i aria-hidden="true" key={tick} style={{ left: fraction(tick) * 100 + "%" }} />
          ))}
          <input
            aria-label="Scrub eclipse over Luxor"
            aria-valuetext={utc(at) + " UTC, " + coverage + " percent covered"}
            type="range"
            min={start}
            max={end}
            step="1000"
            value={at}
            onChange={(e) => setTime(e.currentTarget.valueAsNumber)}
          />
        </div>
        <div className="luxor-times">
          <span>{utc(start).slice(0, 5)}</span>
          <button type="button" onClick={() => setTime(Math.round(lunarContact / 1000) * 1000)}>
            Totality · {durationLabel((lastContact - firstContact) / 1000)}
          </button>
          <span>{utc(end).slice(0, 5)}</span>
        </div>
      </div>
      <details className="luxor-source">
        <summary>Sources</summary>
        <p>
          Local contact times predicted from{" "}
          <a href={elementsSource} target="_blank" rel="noreferrer">
            NASA eclipse elements
          </a>
          . Surface imagery from NASA Terra MODIS, 10 Feb 2025.
        </p>
      </details>
    </section>
  );
}
