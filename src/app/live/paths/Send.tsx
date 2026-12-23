import { SafeAreas } from "../SafeAreas";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { reportAnalytics } from "../../../../analytics/browser";
import { clipType, recordCanvas } from "../../capture/clipRecorder";
import { downloadStill } from "../../stillDelivery";
import { ShareActions } from "../MomentActions";
import { Top, Paper } from "./Controls";
import { pairPath, type Pair } from "./links";
import { pairArt } from "./pairArt";

type Props = { pair: Pair; home: () => void; edit: () => void };
export default function Send({ pair, home, edit }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState(0);
  const [preview, inspect] = useState(false);
  const [recording, run] = useState(false);
  const [message, say] = useState("");
  const [clip, save] = useState<File | null>(null);
  const [paint, ready] = useState<Awaited<ReturnType<typeof pairArt>> | null>(null);
  const { first, second, at } = pair;
  const mime = clipType();
  const title = first + " and " + second;
  const url = location.origin + pairPath(pair);
  useEffect(() => {
    reportAnalytics({ name: "postcard_opened" });
    let closed = false;
    pairArt({ first, second, at })
      .then((draw) => {
        if (!closed) ready(() => draw);
      })
      .catch(() => {
        if (!closed) say("Artwork unavailable. You can still share the link.");
      });
    return () => {
      closed = true;
    };
  }, [first, second, at]);
  useLayoutEffect(() => {
    if (!paint) return;
    const node = canvas.current!;
    paint(node);
    if (!recording || !mime) return;
    let recorder: ReturnType<typeof recordCanvas> | undefined;
    const fail = () => {
      say("Recording stopped. Try again or save an image.");
      run(false);
    };
    const visibility = () => {
      if (document.hidden) fail();
    };
    const start = performance.now();
    try {
      recorder = recordCanvas(
        node,
        node.getContext("2d")!,
        mime,
        8,
        (file) => {
          save(file);
          run(false);
          reportAnalytics({ name: "clip_created" });
        },
        fail,
        () => {},
        () => paint(node, Math.min(1, (performance.now() - start) / 8000)),
      );
      document.addEventListener("visibilitychange", visibility);
    } catch {
      fail();
    }
    return () => {
      recorder?.cancel();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [recording, mode, mime, paint]);
  function download(file: File) {
    try {
      downloadStill(file);
      reportAnalytics({ name: "postcard_created" });
    } catch {
      say("Couldn’t download. Try sharing the link.");
    }
  }
  function image() {
    try {
      canvas.current!.toBlob((blob) => {
        if (blob) download(new File([blob], "meanwhile-pair.png", { type: "image/png" }));
        else say("Image unavailable. Try the link instead.");
      });
    } catch {
      say("Image unavailable. Try the link instead.");
    }
  }
  return (
    <div className="send">
      <Top home={home} label="Edit cities" action={edit} />
      <div className="sendBody">
        <div className="artbox">
          <span className="guideframe">
            <canvas
              aria-label={title + " at the same moment"}
              ref={canvas}
              width={mode === 2 ? 1200 : 1080}
              height={[1080, 1920, 630][mode]}
            />
          </span>
        </div>
        <section>
          <small>Share studio</small>
          <h1>Two skies.</h1>
          <p>{title} at the same moment.</p>
          <div className="format">
            {["Square", "Portrait", "Link card"].map((name, i) => (
              <button
                key={name}
                aria-pressed={mode === i}
                disabled={recording}
                onClick={() => {
                  save(null);
                  setMode(i);
                }}
              >
                {name}
              </button>
            ))}
          </div>
          {mode === 1 && <SafeAreas />}
          <div className="sendOptions">
            <button className="primary" disabled={!paint || recording} onClick={image}>
              Save image ↓
            </button>
            {mime && (
              <button
                className="edge"
                disabled={!paint}
                onClick={() => {
                  say("");
                  save(null);
                  run(!recording);
                }}
              >
                {recording ? "Stop clip" : "Preview 8s"}
              </button>
            )}
            {clip && <button onClick={() => download(clip)}>Save clip ↓</button>}
            <button disabled={recording} onClick={() => inspect(true)}>
              Preview link ↗
            </button>
          </div>
          <div className="credit" role="status">
            {message || (recording ? "Making your clip…" : "Illustrated horizons · Local time")}
          </div>
        </section>
      </div>
      {preview && (
        <Paper title={title} close={() => inspect(false)}>
          <p>Open both skies at this instant on meanwhile.aidenjang.com.</p>
          <ShareActions
            payload={{ title, text: "Two skies at the same moment.", url }}
            success="Pair shared."
          />
        </Paper>
      )}
    </div>
  );
}
