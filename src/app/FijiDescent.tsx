import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { StoryBar } from "./cinema/StoryBar";
import { StoryOnward } from "./continuity/StoryOnward";
import { depthRecords, type DepthRecord } from "../data/depthRecords";
import { FijiSection } from "./FijiSection";
import type { Controls } from "../globe/controls";
import { useDescentScrub, useDescentWheel } from "./useDescentScrub";
import { useMedia } from "./useNarrow";
import { FijiStoryPicker, type FijiStory } from "./FijiStoryPicker";
import { useShowStoryMarkers } from "./discovery/StoryMarkers";
import { useStoryNavigation } from "./journeys/StoryNavigation";
import "./fiji-story-picker.css";
import "./fiji-descent.css";

const august = depthRecords[0];
const september = depthRecords[1];

const recordUrl = (id: string) => `https://earthquake.usgs.gov/earthquakes/eventpage/${id}`;

export function FijiLocator({ onOpen }: { onOpen: (opener: HTMLElement) => void }) {
  if (!useShowStoryMarkers()) return null;
  return (
    <button
      id="fiji-locator"
      className="fiji-locator"
      data-fiji-locator=""
      data-observation-anchor=""
      data-compact-anchor=""
      data-lon={august.lon}
      data-lat={august.lat}
      type="button"
      onClick={(event) => onOpen(event.currentTarget)}
      aria-label="Descend beneath Fiji"
    >
      <i aria-hidden="true" />
      <span>Beneath Fiji</span>
    </button>
  );
}

export function FijiDescent({
  depth,
  displayDepth,
  map,
  controls,
  setDepth,
  closing,
  onBack,
  onExplore,
  onPacific,
  leave,
  openStatus,
}: {
  depth: number;
  displayDepth: number;
  map: boolean;
  controls: Controls | undefined;
  setDepth: (depth: number) => void;
  closing: boolean;
  onBack: () => void;
  onExplore: (record: DepthRecord) => void;
  onPacific: (opener: HTMLButtonElement) => void;
  leave: (next: () => void) => void;
  openStatus: string;
}) {
  const stage = useRef<HTMLElement>(null);
  const navigation = useStoryNavigation();
  const unavailable = navigation ? navigation.unavailable("pacific") : "Story playback needs the globe.";
  function chooseStory(story: FijiStory, opener: HTMLButtonElement) {
    if (!navigation || unavailable || closing) return;
    if (story === "pacific") onPacific(opener);
    else
      leave(() =>
        navigation.resume({ id: story, seen: Date.now(), position: {} }, opener.id, false, { map }),
      );
  }
  const back = useRef<HTMLButtonElement>(null);
  const [resumed] = useState(depth > 0);
  const [ready, setReady] = useState(resumed);

  const reached = depth >= august.depthKm;
  const record = depth >= september.depthKm ? september : august;
  const directTouch = useMedia("(pointer: coarse)");
  const scrub = useDescentScrub(depth, september.depthKm, 10, !closing, setDepth);
  useDescentWheel(stage, scrub.move);

  useLayoutEffect(() => {
    if (!controls) return;
    controls.setDepthScrub(scrub.move);
    return () => controls.setDepthScrub(null);
  }, [controls, scrub]);

  useLayoutEffect(() => {
    if (!resumed) back.current?.focus({ preventScroll: true });
  }, [resumed]);

  useEffect(() => {
    if (ready || !controls) return;
    let frame = 0;
    const check = () => {
      if (controls.framingReady()) setReady(true);
      else frame = requestAnimationFrame(check);
    };
    frame = requestAnimationFrame(check);
    return () => cancelAnimationFrame(frame);
  }, [controls, ready]);

  const depthText = String(Math.round(depth * 10) / 10);
  const jump = (target: number) => {
    scrub.stop();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setDepth(target);
    else scrub.move((target - depth) / september.depthKm, "wheel");
  };

  return (
    <section
      ref={stage}
      className="fiji-descent"
      aria-label="Beneath Fiji"
      data-fiji-lon={august.lon}
      data-fiji-lat={august.lat}
      data-arrived={ready || undefined}
      data-returning={closing || undefined}
      data-map={map || undefined}
      data-reached={reached || undefined}
      onPointerDownCapture={scrub.stop}
      onKeyDownCapture={scrub.stop}
      style={{ "--fiji-fraction": depth / september.depthKm } as CSSProperties}
    >
      <FijiSection depth={displayDepth} onSelectDepth={jump} onScrub={scrub.move} />
      <StoryBar
        title="Below the Surface"
        back={
          <button
            ref={back}
            type="button"
            className="fiji-back"
            onClick={onBack}
            aria-label="Back to previous view"
          >
            Back
          </button>
        }
        infoId="fiji-method"
        info={
          <>
            <p>
              This 900 km section passes through two earthquake origins in the USGS catalogue. The smaller
              points are earthquakes recorded within 100 km of either side, projected onto the section.
            </p>
            <p>
              The background catalogue covers magnitude 4.5 and above at depths of at least 300 km, from
              August 2020 to August 2025. Surface relief comes from{" "}
              <a href="/fiji/relief-source.txt" target="_blank" rel="noreferrer">
                GEBCO 2026
              </a>
              .
            </p>
            <p>
              Vertical scale <span data-section-ratio="">section closed</span>. Seafloor relief is exaggerated
              fourfold. The shading is illustrative.
            </p>
          </>
        }
        shareUrl={() => location.href}
      >
        <FijiStoryPicker onChoose={chooseStory} unavailable={unavailable} />
      </StoryBar>
      <div className="fiji-title cinema-hero">
        <div className="cinema-kicker">
          Fiji Islands <span>·</span> 2018
        </div>
        <h2 className="cinema-title">Beneath Fiji</h2>
        <p>Two earthquakes struck 18 days apart. The second began 70.8 km deeper.</p>
      </div>
      <div className="fiji-depth-control">
        <span aria-hidden="true">0</span>
        <input
          aria-label="Descend beneath the waterline"
          aria-orientation="vertical"
          aria-valuetext={depth === 0 ? "Sea level" : `${depth} kilometres below sea level`}
          type="range"
          min={0}
          max={september.depthKm}
          step="0.1"
          value={depth}
          disabled={closing}
          onChange={(event) => setDepth(event.currentTarget.valueAsNumber)}
          onKeyDown={(event) => {
            const offsets: Record<string, number> = {
              ArrowDown: 15,
              ArrowRight: 15,
              ArrowUp: -15,
              ArrowLeft: -15,
              PageDown: 100,
              PageUp: -100,
            };
            const key = event.key;
            if (!(key === "Home" || key === "End" || key in offsets)) return;
            event.preventDefault();
            const next = key === "Home" ? 0 : key === "End" ? september.depthKm : depth + offsets[key]!;
            setDepth(Math.max(0, Math.min(september.depthKm, next)));
          }}
        />
        <span aria-hidden="true">670.8</span>
      </div>
      <div className="fiji-reading">
        {reached ? (
          <button
            className="fiji-nearby"
            type="button"
            id="fiji-explore-nearby"
            disabled={closing}
            aria-label={`Explore nearby earthquakes · ${record.title}`}
            title="Explore nearby earthquakes"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              onExplore(record);
            }}
          >
            {record.title.replace(", Fiji", "")} <span aria-hidden="true">↗</span>
          </button>
        ) : (
          <p className="fiji-invitation">
            {depth === 0
              ? directTouch
                ? "Drag down to open the section"
                : "Scroll down to open the section"
              : "August quake at 600 km"}
          </p>
        )}
        <div className="fiji-metrics">
          <div>
            <strong>
              {depthText}
              <small> km</small>
            </strong>
            {depth === 0 ? "Sea level" : "Below sea level"}
          </div>
          {reached && (
            <div>
              <strong>{record.magnitude.toFixed(1)}</strong>
              {depth > record.depthKm
                ? `${record.scale} at ${record.depthKm} km`
                : `Magnitude · ${record.scale}`}
            </div>
          )}
        </div>
        <div className="fiji-dates" role="group" aria-label="Compare earthquakes">
          {[august, september].map((quake) => {
            const first = quake === august;
            const date = first ? "19 Aug 2018" : "6 Sep 2018";
            return (
              <button
                key={quake.id}
                type="button"
                aria-pressed={reached && record === quake}
                aria-label={`${date} · ${first ? "August" : "September"} quake`}
                disabled={closing}
                onClick={() => jump(quake.depthKm)}
              >
                <time dateTime={quake.at}>{date}</time>
              </button>
            );
          })}
        </div>
      </div>
      {openStatus && (
        <p className="fiji-open-status" role="status">
          {openStatus}
        </p>
      )}
      <div className="fiji-credit">
        <div className="fiji-legend">
          <span>2020–25 earthquakes</span>
          <span>900 km across</span>
        </div>
        <div className="fiji-record">
          <span>
            {reached ? (
              <a aria-label="USGS record" href={recordUrl(record.id)} target="_blank" rel="noreferrer">
                USGS
              </a>
            ) : (
              "USGS"
            )}
            {" · "}
            <a href="/fiji/relief-source.txt" target="_blank" rel="noreferrer">
              GEBCO
            </a>
          </span>
          {reached && (
            <StoryOnward
              id="fiji-open-aloha"
              label="Through the Pacific"
              disabled={!!unavailable}
              onClick={(event) => onPacific(event.currentTarget)}
            />
          )}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => document.getElementById("fiji-method")?.click()}
          >
            Section notes <span aria-hidden="true">↗</span>
          </button>
        </div>
      </div>
    </section>
  );
}
