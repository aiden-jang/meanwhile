import { SafeAreas } from "./SafeAreas";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { skyCities } from "../tonight/cities";
import { downloadStill } from "../stillDelivery";
import { clipType, recordCanvas } from "../capture/clipRecorder";
import { skySelection } from "./skySelection";
import { evening, skyReading } from "./evening";
import { liveUrl, readLiveLink, labels } from "./snapshot";
import { ShareActions, type Capture } from "./MomentActions";
import { editionDate, utc, type LiveMoment } from "./moment";
import { picture, paintCard, type SkyCard, type Card } from "./postcard";
import "./studio.css";

type Stop = { moment: LiveMoment; index: number; capture: Capture; city: SkyCard["night"]["city"] };
function globeCard({ moment, index, capture }: Stop): Card {
  const { snapshot, at, stops } = moment;
  const point = stops[index]!;
  const url = liveUrl({ snapshot, index }, location.origin);
  return {
    title: point.name,
    stamp: editionDate(at) + " · " + utc(at),
    source: point.source,
    caption: point.tag,
    url: readLiveLink(new URL(url), Date.now()) ? url : "",
    capture,
  };
}
function skyCard(sky: SkyCard): Card {
  const { night, when, reading } = sky;
  const { hash } = skySelection(night, when, reading.target);
  const date = new Date(when).toLocaleDateString("en-GB", {
    timeZone: night.city.zone,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return {
    title: night.city.name,
    stamp: date + " · " + night.clock(when) + " local",
    source:
      reading.target.kind === "aurora" ? "NOAA forecast · May change" : "Calculated sky · Local horizon",
    caption: reading.title,
    url: new URL("/#" + hash, location.origin).href,
    sky,
  };
}
export function Studio({ sky, live }: { sky?: SkyCard; live?: Stop }) {
  const [city, pick] = useState(sky?.night.city ?? live!.city);
  const [skyMode, choose] = useState(Boolean(sky));
  const [now] = useState(Date.now);
  const [format, change] = useState(0);
  const card = useMemo(() => {
    if (!skyMode) return globeCard(live!);
    if (sky && sky.night.city.name === city.name) return skyCard(sky);
    const night = evening(city, now),
      when = night.initial;
    return skyCard({ night, when, reading: skyReading(night, when, "Moon", null, now) });
  }, [city, sky, skyMode, live, now]);
  return (
    <div className="share-studio">
      <Artwork key={card.url + format} card={card} format={format} />
      <div>
        <small className="live-kicker">Share studio</small>
        <h2 id="live-title">{card.title}</h2>
        <p className="studio-info">
          {card.stamp}
          <br />
          {card.caption} · {card.source}
        </p>
        {live && (
          <div className="live-filter studio-subject" role="group" aria-label="Postcard subject">
            <button aria-pressed={!skyMode} onClick={() => choose(false)}>
              {live.moment.snapshot.kind === "solar" || live.index !== 0
                ? "Globe"
                : labels[live.moment.snapshot.kind]}
            </button>
            <button aria-pressed={skyMode} onClick={() => choose(true)}>
              Sky postcard
            </button>
          </div>
        )}
        {skyMode && (
          <select
            aria-label="Postcard city"
            value={city.name}
            onChange={(e) => pick(skyCities.find((c) => c.name === e.currentTarget.value) ?? city)}
          >
            {skyCities.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        )}
        <div className="live-filter studio-format" role="group" aria-label="Export format">
          {["9∶16", "Square", "8 sec clip"].map((text, i) => (
            <button key={text} onClick={() => change(i)} aria-pressed={i === format}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {i === 0 ? (
                  <rect x="6" y="2" width="12" height="20" rx="1" />
                ) : i === 1 ? (
                  <rect x="3" y="3" width="18" height="18" rx="1" />
                ) : (
                  <path d="M3 5h18v14H3zM10 9l5 3-5 3z" />
                )}
              </svg>
              {text}
            </button>
          ))}
        </div>
        {format !== 1 && <SafeAreas />}
        {card.url ? (
          <ShareActions
            key={card.url}
            payload={{
              url: card.url,
              title: card.title + " · meanwhile.",
              text: card.caption + " · " + card.stamp,
            }}
            success="Shared."
          />
        ) : (
          <p role="status">This reading can’t be linked. Choose another moment.</p>
        )}
      </div>
    </div>
  );
}

function Artwork({ card, format }: { card: Card; format: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [message, say] = useState("");
  const [active, start] = useState(false);
  const [file, save] = useState<File | null>(null);
  const [retry, refresh] = useState(0);
  const clip = format === 2;
  const mime = clip && typeof HTMLCanvasElement.prototype.captureStream === "function" ? clipType() : null;
  const [input] = useState(card);
  const art = useRef<HTMLCanvasElement | null>(null);
  useLayoutEffect(() => {
    let closed = false;
    const node = canvas.current!;
    picture(input)
      .then(async (image) => {
        await document.fonts.ready;
        if (closed) return;
        art.current = image;
        paintCard(node, image, input);
        setReady(true);
        say("");
      })
      .catch(() => {
        if (!closed) say("Artwork unavailable. You can still use the link.");
      });
    return () => {
      closed = true;
    };
  }, [input, retry]);
  useLayoutEffect(() => {
    if (!active || !mime) return;
    const node = canvas.current!,
      ctx = node.getContext("2d")!;
    let closed = false,
      recorder: ReturnType<typeof recordCanvas> | undefined;
    function fail() {
      if (closed) return;
      say("Recording stopped. Try again or select an image.");
      start(false);
    }
    const hide = () => {
      if (document.hidden) fail();
    };
    const t = performance.now();
    function draw() {
      if (closed) return;
      paintCard(node, art.current!, input, Math.min(1, (performance.now() - t) / 8000));
    }
    try {
      paintCard(node, art.current!, input);
      recorder = recordCanvas(
        node,
        ctx,
        mime,
        8,
        (f) => {
          if (!closed) {
            save(f);
            start(false);
          }
        },
        fail,
        () => {},
        draw,
      );
      document.addEventListener("visibilitychange", hide);
    } catch {
      fail();
    }
    return () => {
      closed = true;
      recorder?.cancel();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [active, input, mime]);
  function image() {
    try {
      canvas.current!.toBlob((blob) => {
        if (!blob) return say("Couldn’t create the image.");
        try {
          downloadStill(new File([blob], "meanwhile.png", { type: "image/png" }));
        } catch {
          say("Download unavailable. Use the link instead.");
        }
      }, "image/png");
    } catch {
      say("Couldn’t export this image.");
    }
  }
  return (
    <div className="studio-art">
      <span className="guideframe">
        <canvas
          ref={canvas}
          width={1080}
          height={format === 1 ? 1080 : 1920}
          aria-label={card.title + " · " + card.caption}
          role="img"
        />
      </span>
      <div>
        {!ready && message ? (
          <button onClick={() => refresh((n) => n + 1)}>Retry artwork</button>
        ) : !clip ? (
          <button className="live-take" disabled={!ready} onClick={image}>
            Save image ↓
          </button>
        ) : mime ? (
          <>
            <button
              disabled={!ready}
              className="live-take"
              onClick={() => {
                say("");
                save(null);
                start(!active);
              }}
            >
              {active ? "Stop preview" : file ? "Record again" : "Play clip"}
            </button>
            {file && <button onClick={() => downloadStill(file)}>Save clip ↓</button>}
          </>
        ) : (
          <p>Clip recording is unavailable here. Choose an image.</p>
        )}
      </div>
      <small role="status">{message || (active ? "Recording 8 seconds…" : "")}</small>
    </div>
  );
}
