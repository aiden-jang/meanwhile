import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { reportAnalytics } from "../../../analytics/browser";
import { CopyLink } from "../CopyLink";
import { liveUrl, readLiveLink } from "./snapshot";
import { utc, type LiveMoment } from "./moment";
import "./moments.css";

export const momentIcons = {
  quake: "M3 12h4l2-5 3 11 3-15 2 9h4",
  aurora: "M2 16Q7 12 9 6T12 10T16 12T22 3M3 20Q8 16 10 11T14 15T21 11",
  storm: "M17 3C8 4 4 10 7 15S19 18 19 10C19 6 13 5 10 8M7 21Q16 20 19 12M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  solar: "M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 1v2m0 18v2M1 12h2m18 0h2",
};
export function Playback({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
      <path d={playing ? "M5 4h5v16H5zM14 4h5v16h-5z" : "M6 4 20 12 6 20Z"} />
    </svg>
  );
}

export function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 15V3m-5 5 5-5 5 5M5 11H4v10h16V11h-1" />
    </svg>
  );
}
function caption({ snapshot, stops }: LiveMoment) {
  switch (snapshot.kind) {
    case "quake":
      return snapshot.source.toUpperCase() + " · " + stops[0].tag;
    case "aurora":
      return "NOAA forecast · " + stops[0].tag;
    case "storm":
      return snapshot.peakKmh === null
        ? "GDACS · Cyclone"
        : `Cyclone · ${Math.round(snapshot.peakKmh)} km/h peak`;
    case "solar":
      return "Calculated sunlight";
  }
}

export function Picker({
  choices,
  current,
  select,
}: {
  choices: LiveMoment[];
  current: LiveMoment;
  select: (m: LiveMoment) => void;
}) {
  return (
    <>
      <h2 id="live-title">Choose a moment.</h2>
      {choices.map((m) => {
        const { kind } = m.snapshot;
        const selected = kind === current.snapshot.kind && m.at === current.at;
        return (
          <button
            key={kind}
            type="button"
            className="moment-option"
            data-kind={kind}
            aria-pressed={selected}
            onClick={() => select(m)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={momentIcons[kind]} />
            </svg>
            <span>
              <b>{m.stops[0].name}</b>
              <small>{caption(m)}</small>
            </span>
            <time dateTime={new Date(m.at).toISOString()}>{utc(m.at)}</time>
            <span aria-hidden="true">{selected ? "✓" : "→"}</span>
          </button>
        );
      })}
      <p>Each tour follows one moment across three places.</p>
    </>
  );
}

export type Capture = RefObject<() => HTMLCanvasElement | null>;
export function ShareMoment({
  moment,
  index,
  capture,
}: {
  moment: LiveMoment;
  index: number;
  capture: Capture;
}) {
  const art = useRef<HTMLCanvasElement>(null);
  const { snapshot, stops, at } = moment;
  const point = stops[index]!;
  const url = liveUrl({ snapshot, index }, location.origin);
  const valid = !!readLiveLink(new URL(url), Date.now());
  const date = new Date(at).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const payload = { url, title: `${point.name} · meanwhile.`, text: `${point.name} · ${date} · ${utc(at)}` };
  useLayoutEffect(() => {
    const canvas = art.current,
      ctx = canvas?.getContext("2d");
    if (!ctx || !canvas) return;
    // Copy the WebGL frame before the browser clears the drawing buffer.
    const source = capture.current?.();
    if (!source?.width || !source.height) return;
    const bleed = Number(getComputedStyle(source).getPropertyValue("--landing-sky-bleed")) / 100 || 0;
    const scale = 590 / Math.min(source.height, source.width * (1 - bleed));
    const width = source.width * scale,
      height = source.height * scale;
    ctx.fillStyle = "#06101d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 731 - ((1 + bleed) * width) / 2, 260 - height / 2, width, height);
  }, [capture]);
  return (
    <>
      <h2 id="live-title">Share this moment.</h2>
      <div className="moment-card">
        <canvas ref={art} width="960" height="504" aria-hidden="true" />
        <div>meanwhile.</div>
        <strong>{point.name}.</strong>
        <div>{index === 0 ? caption(moment) : point.tag}</div>
        <small>
          {date} · {utc(at)}
        </small>
      </div>
      {valid ? (
        <>
          <p>Your link opens here at {utc(at)}. Anyone can play the tour from this stop.</p>
          <ShareActions payload={payload} success="Moment shared." />
        </>
      ) : (
        <p role="status">This reading can’t be shared. Choose another moment.</p>
      )}
    </>
  );
}

export function ShareActions({
  payload,
  success,
}: {
  payload: { url: string; title: string; text: string };
  success: string;
}) {
  const { url } = payload;
  const [notice, setNotice] = useState("");
  async function share() {
    setNotice("");
    try {
      await navigator.share(payload);
      reportAnalytics({ name: "share_created" });
      setNotice(success);
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        setNotice("Sharing is unavailable. Use Copy link instead.");
    }
  }
  return (
    <>
      <div className="moment-actions">
        <CopyLink format={() => url} />
        {typeof navigator.share === "function" && (
          <button type="button" onClick={() => void share()}>
            <ShareIcon />
            Share…
          </button>
        )}
      </div>
      <span role="status">{notice}</span>
      <a className="moment-preview" href={url} target="_blank" rel="noopener noreferrer">
        Preview shared link ↗
      </a>
    </>
  );
}

export function LightControl({
  at,
  offset,
  setOffset,
}: {
  at: number;
  offset: number;
  setOffset: (v: number) => void;
}) {
  return (
    <>
      <small>Day–night</small>
      <h2 id="live-title">Move the light.</h2>
      <output>{utc(at + offset * 60000)}</output>
      <input
        type="range"
        aria-label="Day–night time"
        aria-valuetext={utc(at + offset * 60000)}
        value={offset}
        min="-360"
        max="360"
        step="1"
        onChange={(e) => setOffset(e.currentTarget.valueAsNumber)}
      />
      <p>Only the lighting changes. Close to restore the original time.</p>
    </>
  );
}
