import { useLayoutEffect, useRef, useState, type PointerEvent, type CSSProperties } from "react";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { Artwork, coverStyle, sky } from "./Artwork";
import { FilmPlayer } from "./FilmPlayer";
import { Postcard } from "./Postcard";
import { filmIds, type FilmId } from "./filmIds";
import { archiveFrames } from "./filmTime";
import { films } from "./films";
import { selectFilm } from "./filmLocation";
import { filmEvidence } from "./evidence";
import { usePlayback } from "./usePlayback";
import "./theatre.css";
import "./player.css";
import "./gallery.css";

type Panel = "index" | "notes" | null;
type Props = { id: FilmId; panel: Panel; setPanel: (panel: Panel) => void; exit: (story?: string) => void };
const num = (index: number) => String(index + 1).padStart(2, "0");

function FilmIndex({ close, active }: { close: () => void; active: FilmId }) {
  return (
    <section className="film-index" aria-label="Cinema scenes">
      <div className="film-index-head">
        <h2>All scenes</h2>
        <button className="film-pill" type="button" onClick={close}>
          Back to scene
        </button>
      </div>
      <div className="film-grid">
        {filmIds.map((key, index) => (
          <button
            key={key}
            type="button"
            aria-current={key === active ? "true" : undefined}
            onClick={() => {
              close();
              selectFilm(key);
            }}
          >
            <span className="film-mini" style={coverStyle(films[key].art)} />
            <span>
              <small>{num(index)}</small>
              {films[key].title}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Discover() {
  return (
    <div className="film-covers">
      {(["aurora", "meteor", "shadow", "orbit", "sun"] as const).map((key, index) => (
        <button type="button" key={key} onClick={() => selectFilm(key)}>
          <span className="film-cover" style={coverStyle(films[key].art)} />
          <span className="film-cover-title">
            {["Aurora", "Meteors", "Eclipse", "Orbit", "Sun Watch"][index]}
          </span>
          <span className="film-cover-top">
            {num(filmIds.indexOf(key))}
            <span aria-hidden="true">↗</span>
          </span>
        </button>
      ))}
    </div>
  );
}

function Notes({ id, p, exit, close }: { id: FilmId; p: number; exit: Props["exit"]; close: () => void }) {
  const navigation = useStoryNavigation();
  const evidence = filmEvidence(id, p);
  const same = evidence?.story === navigation?.active;
  const unavailable = evidence && !same ? navigation?.unavailable(evidence.story) : null;
  const description =
    id === "discover"
      ? "Pick a cover to start an illustrated story. Open All scenes to see the entire collection."
      : id === "ambient"
        ? "This polar view uses rendered clouds and city lights. Hide the controls and tap anywhere to bring them back."
        : "Each postcard uses an illustration of the northern lights. Saving a postcard creates a JPEG on this device.";
  return (
    <section className="film-notes" aria-label="Scene notes">
      <small>Illustrated scene · {num(filmIds.indexOf(id))}</small>
      <h2>{films[id].title}</h2>
      <p>{evidence?.note ?? description}</p>
      {evidence && (
        <p className="film-disclaimer">
          The motion and timing here are illustrative. Open the observation for its data and sources.
        </p>
      )}
      {unavailable && <p role="status">{unavailable}</p>}
      <div>
        {evidence && (
          <button
            type="button"
            className="film-pill"
            disabled={!!unavailable}
            onClick={() => exit(evidence.story)}
          >
            {same ? "Return to observation" : evidence.label}
          </button>
        )}
        <button type="button" className="film-pill" onClick={close}>
          Back to scene
        </button>
      </div>
    </section>
  );
}
function planeSize(width: number, height: number) {
  const phone = width / height < 0.92;
  const scale = Math.min(width / (phone ? 390 : 1440), height / (phone ? 844 : 900));
  return { phone, scale };
}

export default function Theatre({ id, panel, setPanel, exit }: Props) {
  const root = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(() => planeSize(innerWidth, innerHeight));
  const [quiet, setQuiet] = useState(false);
  const { phone, scale } = size;
  const playback = usePlayback(id, !!panel);
  const { p, seek } = playback;
  const film = films[id],
    index = filmIds.indexOf(id);
  const chapter = Math.round(p * 3);
  const activeTrigger = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const resize = new ResizeObserver(([entry]) =>
      setSize(planeSize(entry.contentRect.width, entry.contentRect.height)),
    );
    resize.observe(root.current!);
    return () => resize.disconnect();
  }, []);
  useLayoutEffect(() => {
    stage.current!.inert = !!panel;
    const target = panel
      ? root.current?.querySelector<HTMLElement>(".film-index-head button,.film-notes button:not(:disabled)")
      : (activeTrigger.current ?? root.current?.querySelector<HTMLElement>(".film-home"));
    target?.focus({ preventScroll: true });
  }, [panel]);
  function changeScene(direction: number) {
    selectFilm(filmIds[(index + direction + filmIds.length) % filmIds.length]);
  }
  function scrub(event: PointerEvent<HTMLDivElement>) {
    const pad = event.currentTarget;
    const box = pad.getBoundingClientRect();
    seek(((event.clientX - box.left) / scale - (phone ? 38 : 645)) / (phone ? 314 : 675));
  }
  const group = index < 8 ? "After Dark" : index < 15 ? "Earth in Motion" : "Observatory";
  const open = (name: Panel, button: HTMLElement) => {
    activeTrigger.current = button;
    setPanel(name);
  };
  const style = {
    "--film-accent": film.color,
    "--film-scale": scale,
    "--film-hit": 44 / scale + "px",
  } as CSSProperties;
  return (
    <div
      className="film-root"
      ref={root}
      style={style}
      onKeyDown={(event) => {
        if (panel || event.target instanceof HTMLInputElement) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          changeScene(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div className={"film-stage" + (phone ? " is-phone" : "")} data-film={id} ref={stage}>
        <Artwork id={id} phone={phone} p={p} />
        {id === "lights" && (
          <div
            className="film-seam"
            aria-hidden="true"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              scrub(event);
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event);
            }}
          />
        )}
        {quiet ? (
          <button
            type="button"
            className="film-wake"
            aria-label="Show controls"
            autoFocus
            onClick={() => {
              setQuiet(false);
              requestAnimationFrame(() =>
                root.current?.querySelector<HTMLButtonElement>(".film-toggle")?.focus(),
              );
            }}
          />
        ) : (
          <>
            <header className="film-bar">
              <button type="button" aria-label="Close Cinema" className="film-home" onClick={() => exit()}>
                <span aria-hidden="true">‹</span>
                <i />
                meanwhile.
              </button>
              <span className="film-series">{group}</span>
              <button
                type="button"
                className="film-counter"
                aria-label="All scenes"
                onClick={(event) => open("index", event.currentTarget)}
              >
                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d="M1 1h6v6H1zm8 0h6v6H9zM1 9h6v6H1zm8 0h6v6H9z" />
                </svg>
                {num(index)} / {filmIds.length}
              </button>
              <button
                type="button"
                aria-label="Scene notes"
                className="film-circle"
                onClick={(event) => open("notes", event.currentTarget)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="22"
                  height="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 11v5m0-9v.5" />
                </svg>
              </button>
            </header>
            {id === "ambient" ? (
              <div className="film-place film-latitude">High Arctic · Night side</div>
            ) : id === "share" ? (
              <Postcard image={sky} />
            ) : (
              <div className="film-intro">
                <div className="film-place">{film.kicker}</div>
                <h2>{film.heading}</h2>
                <p>{film.description}</p>
              </div>
            )}
            {id === "discover" && <Discover />}
            {id === "time" && (
              <button
                className="film-era"
                type="button"
                onClick={(event) => open("notes", event.currentTarget)}
              >
                <span>{film.steps[chapter]}</span>
                {archiveFrames[chapter].title} ↗
              </button>
            )}
            <FilmPlayer id={id} playback={playback} quiet={() => setQuiet(true)} />
            {id !== "discover" && id !== "share" && id !== "ambient" && (
              <button
                type="button"
                className="film-source"
                onClick={(event) => open("notes", event.currentTarget)}
              >
                Illustration · View source ↗
              </button>
            )}
          </>
        )}
      </div>
      {panel && (
        <div className="film-layer">
          {panel === "index" ? (
            <FilmIndex close={() => setPanel(null)} active={id} />
          ) : (
            <Notes id={id} p={p} exit={exit} close={() => setPanel(null)} />
          )}
        </div>
      )}
    </div>
  );
}
