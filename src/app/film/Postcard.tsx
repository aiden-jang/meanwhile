import { useLayoutEffect, useRef, useState } from "react";
import { downloadStill } from "../stillDelivery";
import { loadPostcard, makePostcard, postcardFormats } from "./postcardImage";
import "./postcard.css";

export function Postcard({ image }: { image: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [format, setFormat] = useState<(typeof postcardFormats)[number]>("3:2");
  const [art, setArt] = useState<HTMLImageElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useLayoutEffect(() => {
    let active = true;
    setArt(null);
    setError("");
    void loadPostcard(image).then(
      (value) => active && setArt(value),
      () => active && setError("The artwork could not load."),
    );
    return () => {
      active = false;
    };
  }, [image, attempt]);

  useLayoutEffect(() => {
    setFile(null);
    if (!art || !canvas.current) return;
    let active = true;
    void makePostcard(canvas.current, art, format).then(
      (value) => active && setFile(value),
      () => active && setError("The postcard could not be created."),
    );
    return () => {
      active = false;
    };
  }, [art, format]);

  function save() {
    if (error) return setAttempt((n) => n + 1);
    if (!file) return;
    try {
      downloadStill(file);
    } catch {
      setError("The download could not start.");
    }
  }

  return (
    <>
      <div className="film-post-intro">
        <div className="film-post-place">Observatory · Postcards</div>
        <h2>
          Send a<br /> postcard
        </h2>
        <p>Choose a frame to keep from the night sky.</p>
        <div className="film-post-formats" role="group" aria-label="Postcard aspect ratio">
          {postcardFormats.map((ratio) => (
            <button
              type="button"
              key={ratio}
              aria-label={`Crop ${ratio}`}
              aria-pressed={format === ratio}
              onClick={() => setFormat(ratio)}
            >
              {ratio}
            </button>
          ))}
        </div>
        <button type="button" className="film-post-save" disabled={!file && !error} onClick={save}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 3V16M6 10L12 16 18 10M4 16V21H20V16"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {error ? "Try again" : "Save postcard"}
        </button>
        {error && (
          <div className="film-post-error" role="alert">
            {error}
          </div>
        )}
      </div>
      <div className="film-post-preview" aria-busy={!file && !error}>
        <canvas
          ref={canvas}
          hidden={!art}
          role="img"
          aria-label={`The northern lights over Tromsø, Norway. Illustration in ${format} format.`}
        />
      </div>
    </>
  );
}
