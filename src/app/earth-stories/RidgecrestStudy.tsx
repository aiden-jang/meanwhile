import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { refreshAnnotations } from "../../globe/annotationInput";
import { radarLongitude } from "../../globe/ridgecrestControls";
import records from "../../sources/earth-stories/ridgecrest-study.json";
import type { ReplayProps } from "../observations/RecordedReplay";
import type { ObservationFrame } from "../observations/types";
import { StoryProjection } from "../observations/StoryProjection";
import { useObservationImage } from "../observations/useObservationData";
import { surveyComparison } from "../observations/surveyComparison";
import { asset } from "./types";
import "./ridgecrest-study.css";

const { sites } = records;
const bounds = records.bounds as [number, number, number, number];
const terrain = asset("ridgecrest-topography.webp");
const radar = asset("ridgecrest-radar.webp");
const imageFrame: ObservationFrame = {
  at: Date.parse("2019-07-08T00:00:00Z"),
  raster: { url: terrain, bounds, opacity: 1 },
};
const land = () => {};
const m = (cm: number) => (cm / 100).toFixed(2);
const fmtDate = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
const rangeWest = -117.78,
  rangeEast = -117.33;
const screenAspect = () => (innerWidth < 720 && innerHeight > innerWidth ? innerWidth / innerHeight : 1);
const panOffset = { lon: -117.68, lat: 35.705, zoom: 3.15 };
const portraitOffset = { lon: -117.545, lat: 35.72, zoom: 3.15 };
const wideLens = { globe: 19.0, map: 124, approachSeconds: 0.65 };

const siteDate = (s: (typeof sites)[number]) => fmtDate.format(new Date(s.date));

function FieldRuler({ site }: { site: (typeof sites)[number] }) {
  const end = Math.ceil(site.high / 100) * 100;
  const x = (cm: number) => 3 + (142 * cm) / end;
  return (
    <div className="ridge-register" id="ridge-field-ruler" data-register={site.id}>
      <span className="ridge-feature">
        {site.name} <small>· {site.id}</small>
      </span>
      <strong>
        {m(site.value)} <span>m {site.sense}</span>
      </strong>
      <svg className="ridge-ruler" viewBox="0 0 149 31" aria-hidden="true">
        <path d="M3 17H145" stroke="currentColor" opacity=".45" />
        {Array.from({ length: 21 }, (_, i) => (
          <path
            key={i}
            d={`M${3 + (142 * i) / 20} 17v-${i % 5 === 0 ? 7 : 3}`}
            stroke="currentColor"
            opacity=".55"
          />
        ))}
        <rect
          x={x(site.low)}
          y="11.5"
          width={x(site.high) - x(site.low)}
          height="6"
          fill="currentColor"
          opacity=".45"
        />
        <path d={`M${x(site.low)} 10v9m${x(site.high) - x(site.low)} -9v9`} stroke="currentColor" />
        <path
          d={`M${x(site.value) - 3.5} 2h7l-3.5 5zM${x(site.value)} 6v14`}
          stroke="currentColor"
          fill="currentColor"
        />
        <text x="3" y="29" fontSize="8" fill="currentColor">
          0
        </text>
        <text x="145" y="29" textAnchor="end" fontSize="8" fill="currentColor">
          {end / 100} m
        </text>
      </svg>
      <span className="ridge-range">
        {m(site.low)}–{m(site.high)} m <small>survey range</small>
      </span>
    </div>
  );
}

export function RidgecrestStudy({
  map,
  onMap,
  onView,
  back,
}: Pick<ReplayProps, "map" | "onMap" | "onView"> & { back: () => void }) {
  const [cursor, setCursor] = useState(0);
  const [compare, setCompare] = useState(false);
  const [edge, setEdge] = useState(50);
  const [aspect, setAspect] = useState(screenAspect);
  const [framedMap, setFramedMap] = useState<boolean | null>(null);
  const framed = framedMap !== null;
  const [drag, setDrag] = useState(false);
  const site = sites[cursor - 1];
  const returnButton = useRef<HTMLButtonElement>(null);
  const world = useRef<HTMLElement>(null);
  const survey = useObservationImage(terrain);
  const scan = useObservationImage(radar);
  const surface = useMemo(
    () => (survey.element && scan.element ? surveyComparison(scan.element, survey.element) : undefined),
    [survey.element, scan.element],
  );
  const target = aspect < 1 ? portraitOffset : panOffset;
  const inspecting = !!site;
  const lens = useMemo(() => {
    if (aspect >= 1) return wideLens;
    const map = inspecting ? 157 : 129;
    // The globe fits the short viewport axis while the map fits its height.
    const globe = map * 0.51 * (1.35 / aspect - 1);
    return { globe, map, approachSeconds: 0.65 };
  }, [aspect, inspecting]);
  const longitude = rangeWest + ((rangeEast - rangeWest) * edge) / 100;
  const split = compare ? (longitude - bounds[0]) / (bounds[2] - bounds[0]) : 0;
  const framing = useMemo(() => ({ map, onReady: () => setFramedMap(map) }), [map]);
  useLayoutEffect(() => {
    const resize = () => setAspect(screenAspect());
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useLayoutEffect(() => {
    if (survey.element || survey.status === "failed") returnButton.current?.focus({ preventScroll: true });
  }, [survey.element, survey.status]);
  useLayoutEffect(() => {
    if (!survey.element) return;
    onView({
      kind: "observation",
      cameraKey: "ridgecrest-field",
      surfaceKey: "ridgecrest",
      image: survey.element,
      target,
      lens,
      frame: imageFrame,
      arrive: land,
      comparisonFrame: framing,
      localSurveyProjection: true,
      showPlateBoundaries: false,
      ...(surface ? { surface, surveyDivider: split } : {}),
    });
  }, [onView, framing, lens, survey.element, target, split, surface]);
  useLayoutEffect(() => refreshAnnotations(), [cursor, compare, edge, framed]);
  const adjust = (value: number) => setEdge(Math.min(100, Math.max(0, Math.round(value))));
  function openRadar() {
    adjust(site ? ((site.lon - rangeWest) / (rangeEast - rangeWest)) * 100 + 8 : 50);
    setCompare(true);
  }
  function readNearest(e: PointerEvent<HTMLElement>) {
    if (!drag || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const anchors = world.current?.querySelectorAll<HTMLElement>("[data-field-stop][data-positioned]");
    if (!anchors) return;
    let nearest = cursor,
      distance = Infinity;
    for (const anchor of anchors) {
      const box = anchor.getBoundingClientRect();
      const d = Math.hypot(box.left + box.width / 2 - e.clientX, box.top + box.height / 2 - e.clientY);
      if (d < distance) {
        nearest = Number(anchor.dataset["fieldStop"]);
        distance = d;
      }
    }
    if (distance < 75) setCursor(nearest);
  }
  function selectPin(e: PointerEvent<HTMLButtonElement>, index: number) {
    if (!e.isPrimary || e.button !== 0) return;
    const field = world.current;
    if (!field) return;
    field.setPointerCapture(e.pointerId);
    setDrag(true);
    setCursor(index);
    e.preventDefault();
  }
  function moveEdge(e: PointerEvent<HTMLInputElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const ratio = radarLongitude(e.currentTarget.parentElement!, e.clientX);
    if (ratio !== undefined) adjust(ratio * 100);
  }
  if (survey.status === "loading") return null;
  if (survey.status === "failed")
    return (
      <section className="ridge-unavailable" aria-label="Ridgecrest field study unavailable">
        <p role="alert">The Ridgecrest terrain couldn’t load.</p>
        <button onClick={survey.retry} type="button">
          Retry terrain
        </button>
        <button ref={returnButton} onClick={back} type="button">
          Back to reading
        </button>
      </section>
    );
  return (
    <section
      ref={world}
      className="ridge-study"
      data-field-study="ridgecrest"
      data-settled-view={framedMap === map ? (map ? "map" : "globe") : undefined}
      data-framed={(framed && !!survey.element) || undefined}
      data-radar={compare || undefined}
      aria-label="Ridgecrest field study"
      onPointerMove={readNearest}
      onLostPointerCapture={() => setDrag(false)}
    >
      <nav className="ridge-nav" aria-label="Field study controls">
        <button ref={returnButton} onClick={back} className="ridge-return" type="button">
          <span aria-hidden="true">←</span> Back to reading
        </button>
        <StoryProjection map={map} onMap={onMap} />
      </nav>
      <header className="ridge-title">
        <p>Mojave Desert, California</p>
        <h2>Ridgecrest</h2>
        <p>
          Surface ruptures <span>·</span> July 2019
        </p>
      </header>
      <div className="ridge-world">
        {sites.map((s, i) => (
          <button
            type="button"
            key={s.id}
            data-field-stop={i + 1}
            data-field-lon={s.lon}
            data-field-lat={s.lat}
            data-active={cursor === i + 1 || undefined}
            data-event={s.magnitude}
            aria-label={`Inspect ${s.name}, site ${s.id}`}
            aria-pressed={cursor === i + 1}
            aria-describedby={cursor === i + 1 ? "ridge-field-ruler" : undefined}
            onPointerDown={(e) => selectPin(e, i + 1)}
            onClick={() => setCursor(i + 1)}
          >
            <i aria-hidden="true" />
          </button>
        ))}
        {!site && (
          <>
            <span className="ridge-event ridge-event-major" data-field-lon="-117.690" data-field-lat="35.874">
              <b>M7.1</b>
              <small>6 July UTC</small>
            </span>
            <span className="ridge-event ridge-event-minor" data-field-lon="-117.590" data-field-lat="35.600">
              <b>M6.4</b>
              <small>4 July UTC</small>
            </span>
          </>
        )}
        {site && (
          <div className="ridge-sample" data-field-lon={site.lon} data-field-lat={site.lat}>
            <FieldRuler site={site} />
          </div>
        )}
        {compare && (
          <div
            className="ridge-edge"
            data-radar-edge=""
            data-west={rangeWest}
            data-east={rangeEast}
            data-edge-lon={longitude}
          >
            <span aria-hidden="true">
              ‹<i />›
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={edge}
              aria-label="Radar wipe"
              aria-valuetext={`Radar edge at ${Math.abs(longitude).toFixed(3)} degrees west`}
              onInput={(e) => adjust(e.currentTarget.valueAsNumber)}
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                e.currentTarget.focus({ preventScroll: true });
              }}
              onPointerMove={moveEdge}
              onPointerUp={moveEdge}
            />
          </div>
        )}
      </div>
      {!compare && (
        <aside className="ridge-scale" aria-label="Map scale">
          <i data-ridge-scale="" />
          <span>5 km</span>
          <small>USGS 3DEP · 100 m contours</small>
        </aside>
      )}
      <div className="ridge-desk">
        <div className="ridge-caption">
          <span>{compare ? "Satellite radar" : "USGS field survey"}</span>
          <strong>
            {compare
              ? "Across both ruptures"
              : site
                ? `M${site.magnitude} rupture`
                : "Two intersecting ruptures"}
          </strong>
          <p>
            {compare
              ? "ALOS-2 · 16 Apr 2018 – 8 Jul 2019"
              : site
                ? `Site ${site.id} · Observed ${siteDate(site)} 2019`
                : "4–6 July UTC · 8 measured sites"}
          </p>
        </div>
        <div className="ridge-instrument">
          {compare ? (
            <>
              <div className="ridge-track-label">
                <strong>Drag the radar edge</strong>
                <span>ALOS-2</span>
              </div>
              <p className="ridge-radar-unit">
                One color cycle records 11.45 cm of change along the satellite’s line of sight.
              </p>
            </>
          ) : (
            <>
              <label className="ridge-track-label" htmlFor="ridge-traverse">
                <strong>Drag through survey sites</strong>
                <span>{cursor === 0 ? "Overview" : `${cursor} / ${sites.length}`}</span>
              </label>
              <div className="ridge-track">
                <div className="ridge-guides">
                  {Array.from({ length: sites.length + 1 }, (_, i) => (
                    <i key={i} data-on={i === cursor || undefined} />
                  ))}
                </div>
                <input
                  id="ridge-traverse"
                  type="range"
                  aria-describedby={site ? "ridge-field-ruler" : undefined}
                  min="0"
                  max={sites.length}
                  step="1"
                  value={cursor}
                  aria-valuetext={
                    site ? `${site.name}, ${m(site.value)} metres ${site.sense}` : "Overview of both ruptures"
                  }
                  onInput={(e) => setCursor(e.currentTarget.valueAsNumber)}
                />
              </div>
              <div className="ridge-direction">
                <span>Overview</span>
                <span>North to south →</span>
              </div>
            </>
          )}
        </div>
        <button
          type="button"
          className="ridge-compare"
          disabled={!surface}
          onClick={compare ? () => setCompare(false) : openRadar}
        >
          {compare ? "Back to survey" : "Compare radar"} <span aria-hidden="true">{compare ? "↩" : "⇄"}</span>
        </button>
        {scan.status === "failed" && (
          <button type="button" onClick={scan.retry}>
            Retry archived radar
          </button>
        )}
      </div>
    </section>
  );
}
