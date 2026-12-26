import { useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import { StoryBar } from "../cinema/StoryBar";
import { PlaybackButton } from "../PlaybackButton";
import type { ReplayProps } from "../observations/RecordedReplay";
import { ReplayInset } from "../observations/ReplayInset";
import { ShareMoment } from "../observations/StorySession";
import { StoryProjection } from "../observations/StoryProjection";
import { useMedia } from "../useNarrow";
import { useObservatoryEscape } from "../useObservatoryEscape";
import { ExploreStation } from "./ExploreStation";
import { PressureChart } from "./PressureChart";
import { TongaSources } from "./TongaSources";
import { paintTongaScan } from "./drawTonga";
import { honolulu } from "./honolulu";
import { pressureShare } from "./pressureShare";
import {
  START,
  LAST_INFRARED,
  infrared,
  latestScan,
  pressureAt,
  sprite,
  timeIso,
  timeLabel,
} from "./tongaTimeline";
import type { TongaStation, useTongaPlayback } from "./useTongaPlayback";
import "./tonga-recording.css";

type Playback = ReturnType<typeof useTongaPlayback>;

function Scan({ playback, canvas }: { playback: Playback; canvas: RefObject<HTMLCanvasElement> }) {
  const { images, minute, assets } = playback;
  const frame = infrared[latestScan(infrared, minute)]!;
  return (
    <>
      {images.infrared && (
        <figure className="tonga-scan-frame">
          <ReplayInset
            canvasRef={canvas}
            label="GOES-17 · Infrared"
            width={sprite.width}
            height={sprite.height}
            opacity={1}
            paint={(ctx) => paintTongaScan(ctx, minute, images, 0, true)}
          />
          <figcaption className="tonga-sight">
            <span>Hunga Tonga–Hunga Haʻapai</span>
          </figcaption>
        </figure>
      )}
      <div className="cinema-hero">
        <div className="cinema-kicker">
          15 Jan 2022 <span>·</span> South Pacific
        </div>
        <h2 className="cinema-title">
          Tonga’s
          <br />
          shockwave
        </h2>
        <p>The eruption cloud spreads across the Pacific in nine infrared scans.</p>
      </div>
      <div className="tonga-scan-time">
        <time dateTime={timeIso(minute)}>
          {timeLabel(minute)} <span>UTC</span>
        </time>
        <div className="stage-readout">
          {images.infrared ? (
            <>
              <span>GOES-17</span> · <time dateTime={frame.at}>Scan {timeLabel(frame.minute)} UTC</time>
            </>
          ) : (
            <span role="status">
              {assets === "loading"
                ? "Preparing satellite scans…"
                : "Infrared scans unavailable. Station pressure is available."}
            </span>
          )}
        </div>
      </div>
    </>
  );
}

function Pressure({ station, inspect }: { station: TongaStation; inspect: () => void }) {
  return (
    <>
      <div className="cinema-hero">
        <div className="cinema-kicker">
          15 Jan 2022 <span>·</span> {station.id}
        </div>
        <h2 className="cinema-title" aria-label={`A pulse recorded in ${station.name}.`}>
          A pulse in <br />
          {station.name}
        </h2>
        <p>
          {station.id === honolulu.id
            ? "The station recorded a pressure peak almost five hours after the eruption began."
            : "One-minute barometer readings show a pressure pulse from the eruption in Tonga."}
        </p>
      </div>
      <button
        type="button"
        className="tonga-measurement-pin"
        data-observation-anchor=""
        data-lon={station.lon}
        data-lat={station.lat}
        data-compact-anchor=""
        data-projection-anchor="true"
        data-priority-anchor=""
        aria-label={`Inspect ${station.name} pressure`}
        onClick={inspect}
      >
        <span>{station.name}</span>
      </button>
    </>
  );
}

function RecordingControls({
  station,
  playback,
  onRecording,
  onInspect,
  onJourney,
}: {
  station: TongaStation | undefined;
  playback: Playback;
  onRecording: (station?: TongaStation) => void;
  onInspect: () => void;
  onJourney: () => void;
}) {
  const minute = Math.floor(playback.minute);
  const first = station ? station.start : START;
  const last = station ? first + station.values.length - 1 : LAST_INFRARED;
  const player = (
    <PlaybackButton
      playing={playback.view.playing}
      aria-label={playback.view.playing ? "Pause" : minute >= last ? "Replay" : "Play"}
      disabled={!station && !playback.images.infrared}
      ended={minute >= last}
      onClick={() => playback.toggleRecording(first, last)}
    />
  );
  return station ? (
    <div
      className="tonga-record-dock"
      id="observatory-intro"
      tabIndex={-1}
      role="group"
      aria-label={`${station.name} pressure evidence`}
    >
      <span className="tonga-wave-note">Modeled wave · {timeLabel(minute)} UTC</span>
      <div className="tonga-record-value tonga-evidence-reading">
        {player}
        <strong>
          {pressureAt(station, minute)?.toFixed(2) ?? "—"} <span>hPa</span>
        </strong>
        <time dateTime={timeIso(minute)}>{timeLabel(minute)} UTC</time>
      </div>
      <div className="tonga-record-line">
        <span>Station pressure</span>
        <button type="button" onClick={() => playback.scrub(station.peak)}>
          Peak · {timeLabel(station.peak)}
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
            aria-hidden="true"
          >
            <path d="M4 10a8 8 0 1 1 1.5 7M4 4v6h6" />
          </svg>
        </button>
      </div>
      <PressureChart compact recording station={station} minute={minute} onSeek={playback.scrub} />
      <div className="tonga-record-labels">
        {[first, first + 30, first + 60, last].map((at) => (
          <time key={at} dateTime={timeIso(at)} style={{ left: `${(100 * (at - first)) / (last - first)}%` }}>
            {timeLabel(at)}
            {at === last && " UTC"}
          </time>
        ))}
      </div>
      <div className="tonga-record-line">
        <span>ASOS · 1 min</span>
        <button type="button" onClick={onInspect}>
          Inspect reading
        </button>
        <button type="button" onClick={() => onRecording()}>
          Infrared scans <span aria-hidden="true">↗</span>
        </button>
      </div>
    </div>
  ) : (
    <div
      className="tonga-record-dock"
      id="observatory-intro"
      tabIndex={-1}
      role="group"
      aria-label="Tonga playback"
    >
      <div className="tonga-record-line">
        <span>Infrared replay</span>
        <button type="button" onClick={onJourney}>
          Follow the wave
        </button>
        <button type="button" onClick={() => onRecording(honolulu)}>
          Honolulu pressure <span aria-hidden="true">→</span>
        </button>
      </div>
      <div className="tonga-record-track">
        {player}
        <input
          type="range"
          min={first}
          max={last}
          value={minute}
          aria-label="Replay time"
          aria-valuetext={`${timeLabel(minute)} UTC`}
          style={{ "--scan-progress": `${(100 * (minute - first)) / (last - first)}%` } as CSSProperties}
          onInput={(event) => playback.scrub(event.currentTarget.valueAsNumber)}
        />
      </div>
      <div className="tonga-record-labels">
        {infrared
          .filter((_, i) => i % 2 === 0)
          .map(({ minute: at }) => (
            <time key={at} dateTime={timeIso(at)}>
              {timeLabel(at)}
            </time>
          ))}
      </div>
    </div>
  );
}

export function TongaRecording({
  panel,
  playback,
  canvas,
  station,
  onRecording,
  onInspect,
  onJourney,
}: {
  panel: Omit<ReplayProps, "onView">;
  playback: Playback;
  canvas: RefObject<HTMLCanvasElement>;
  station: TongaStation | undefined;
  onRecording: (station?: TongaStation) => void;
  onInspect: () => void;
  onJourney: () => void;
}) {
  useObservatoryEscape(panel.onClose);
  const recording = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    recording.current?.focus({ preventScroll: true });
  }, []);
  const minute = Math.floor(playback.minute);
  const landscape = useMedia("(max-height:620px) and (min-width:600px)");
  const projection = <StoryProjection map={panel.map} onMap={panel.onMap} />;
  return (
    <section
      ref={recording}
      tabIndex={-1}
      className="replay-region tonga-recording"
      data-track={station ? "pressure" : "infrared"}
      aria-label="Tonga’s shockwave"
    >
      <div
        className="replay-stage"
        role="group"
        aria-label={`Tonga’s shockwave on the ${panel.map ? "map" : "globe"}`}
      >
        <StoryBar
          title="Tonga’s shockwave"
          back={<button type="button" aria-label={panel.closeLabel} onClick={panel.onClose} />}
          info={
            <>
              <p>
                {station
                  ? "The pressure trace shows one-minute station readings from ASOS. The wave on Earth is modeled."
                  : "Nine GOES-17 false-color infrared scans were captured ten minutes apart. The replay clock advances between scans."}
              </p>
              <TongaSources />
              {(station || !landscape) && projection}
              {station && (
                <>
                  <ExploreStation station={station} minute={minute} />
                  <button type="button" onClick={onJourney}>
                    Follow the full story
                  </button>
                </>
              )}
              <ShareMoment share={pressureShare} />
            </>
          }
        />
        {station ? (
          <Pressure station={station} inspect={onInspect} />
        ) : (
          <Scan playback={playback} canvas={canvas} />
        )}
        {!station && landscape && projection}
      </div>
      <RecordingControls
        playback={playback}
        station={station}
        onRecording={onRecording}
        onInspect={onInspect}
        onJourney={onJourney}
      />
    </section>
  );
}
