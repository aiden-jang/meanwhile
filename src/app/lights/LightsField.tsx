import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { SURVEY_RASTER_RADIUS } from "../../globe/surveyLens";
import {
  lightsBounds,
  lightsCorners,
  lightsPeriods,
  puertoRico,
} from "../../sources/observations/blackMarble";
import type { ReplayProps } from "../observations/RecordedReplay";
import { StoryProjection } from "../observations/StoryProjection";
import { useMedia } from "../useNarrow";
import { lightsPlaceName, type LightsPlace } from "./lightsSurface";
import { nightSurfaces } from "./lightsFieldSurface";
import "./lights-field.css";

const labels = ["Before María", "First two months", "Months 3–4", "Months 5–6"] as const;
const shortDates = ["Sep–Nov", "Nov–Jan", "Jan–Mar"] as const;
const settle = () => {};
const desktopLens = { globe: 15.2, map: 52, approachSeconds: 0.85 };
const phoneLens = { globe: 88, map: 87, approachSeconds: 0.85 };

export function LightsField({
  place,
  initialPeriod,
  images,
  mask,
  map,
  onMap,
  onView,
  back,
}: Pick<ReplayProps, "map" | "onMap" | "onView"> & {
  place: LightsPlace;
  initialPeriod: number;
  images: readonly HTMLImageElement[];
  mask: HTMLImageElement;
  back: () => void;
}) {
  const [index, setIndex] = useState(initialPeriod);
  const [before, setBefore] = useState(false);
  const [registered, setRegistered] = useState<boolean>();
  const portrait = useMedia("(max-width: 700px) and (orientation: portrait)");
  const returnButton = useRef<HTMLButtonElement>(null);
  const release = useCallback(() => {
    setBefore(false);
  }, []);
  const framing = useMemo(() => ({ map, onReady: () => setRegistered(map) }), [map]);
  const target = useMemo(() => {
    const weight = portrait ? 0.88 : 0.04;
    return {
      lon: puertoRico.lon + (place.point.lon - puertoRico.lon) * weight,
      lat: puertoRico.lat + (place.point.lat - puertoRico.lat) * weight - (portrait ? 0.2 : 0.01),
      zoom: 2.48,
    };
  }, [portrait, place]);
  const shown = before ? 0 : index;
  const period = lightsPeriods[shown]!;
  const surfaces = useMemo(() => nightSurfaces(images, mask), [images, mask]);
  useLayoutEffect(() => {
    onView({
      kind: "observation",
      surfaceKey: "lights-return",
      cameraKey: "night-comparison",
      frame: {
        at: period.at,
        raster: { bounds: lightsBounds, corners: lightsCorners, url: period.image, opacity: 1 },
        reconstruction: true,
      },
      target,
      image: images[shown]!,
      surface: surfaces[shown]!,
      showPlateBoundaries: false,
      localSurveyProjection: true,
      arrive: settle,
      lens: portrait ? phoneLens : desktopLens,
      comparisonFrame: framing,
      holdGeography: registered === map,
    });
  }, [framing, images, map, onView, period, portrait, registered, shown, surfaces, target]);
  useLayoutEffect(() => {
    returnButton.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
    };
  }, [release]);
  const name = lightsPlaceName(place);
  return (
    <section
      className="lights-field"
      data-field-study="lights-return"
      data-ready={registered === map || undefined}
      data-before={before || undefined}
      aria-label="Puerto Rico night-light comparison"
    >
      <div className="lights-field-tools">
        <button className="lights-field-back" type="button" onClick={back} ref={returnButton}>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
            <path d="m9 4-6 6 6 6M3 10h14" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          Back to comparison
        </button>
        <StoryProjection map={map} onMap={onMap} />
      </div>
      <header className="lights-field-title">
        <h2>Lights Return</h2>
        <p>Puerto Rico after Hurricane María</p>
      </header>
      <div className="lights-field-world" aria-hidden="true">
        <div
          className="lights-field-pin"
          data-observation-anchor=""
          data-compact-anchor=""
          data-anchor-radius={SURVEY_RASTER_RADIUS}
          data-lon={place.point.lon}
          data-lat={place.point.lat}
        >
          <i />
          <span>{name}</span>
        </div>
      </div>
      <div className="lights-field-desk">
        <div className="lights-field-observation" aria-live="polite" aria-atomic="true">
          <h3>{labels[shown]}</h3>
          <p>{before ? "Pre-storm baseline" : period.dates + " · two-month average"}</p>
        </div>
        <div className="lights-field-compare">
          <button
            type="button"
            className="lights-field-hold"
            aria-pressed={before}
            disabled={registered !== map}
            aria-label="Hold to see before María"
            onClick={(event) => {
              if (event.detail === 0) setBefore((value) => !value);
            }}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              event.currentTarget.focus({ preventScroll: true });
              setBefore(true);
              event.preventDefault();
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onLostPointerCapture={release}
            onBlur={release}
            onContextMenu={(event) => event.preventDefault()}
            onKeyDown={(event) => {
              if (event.key === " " || event.key === "Enter") {
                event.preventDefault();
                setBefore(true);
              }
            }}
            onKeyUp={(event) => {
              if (event.key === " " || event.key === "Enter") {
                event.preventDefault();
                release();
              }
            }}
          >
            <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="8.7" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <path d="M12 3.3a8.7 8.7 0 0 1 0 17.4Z" fill="currentColor" />
            </svg>
            {before ? "Release to return" : "Hold to see before María"}
          </button>
        </div>
        <div className="lights-field-periods" role="group" aria-label="Two-month observations">
          {shortDates.map((date, i) => (
            <button
              key={date}
              type="button"
              aria-label={lightsPeriods[i + 1]!.dates}
              aria-pressed={index === i + 1}
              onClick={() => {
                release();
                setIndex(i + 1);
              }}
            >
              <i aria-hidden="true" />
              <span>{date}</span>
            </button>
          ))}
        </div>
        <div className="lights-field-source">
          <div className="lights-field-scale">
            <span>Dimmer</span>
            <i aria-hidden="true" />
            <span>Brighter</span>
          </div>
          <p>NASA Black Marble · Relative night light</p>
        </div>
        <p className="lights-field-coverage">
          Land only. Dark areas show little detected light. Individual homes fall below this scale.
        </p>
      </div>
    </section>
  );
}
