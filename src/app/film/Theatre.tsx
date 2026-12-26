import { WordmarkSymbol } from "../Wordmark";
import { useLayoutEffect, useRef, useState, type PointerEvent, type CSSProperties } from "react";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { Artwork, coverStyle, sky } from "./Artwork";
import { FilmPlayer } from "./FilmPlayer";
import { Postcard } from "./Postcard";
import { cinemaIds, filmIds, isFilm, type CinemaId } from "./filmIds";
import type { CinemaPanel } from "./FilmHost";
import { Elsewhere } from "../elsewhere/Elsewhere";
import { elsewhere } from "../elsewhere/catalogue";
import { archiveFrames } from "./filmTime";
import { films } from "./films";
import { selectFilm } from "./filmLocation";
import { filmEvidence } from "./evidence";
import { usePlayback } from "./usePlayback";
import "./theatre.css";
import "./player.css";
import "./gallery.css";

type Props = {
  id: CinemaId;
  panel: CinemaPanel;
  setPanel: (panel: CinemaPanel) => void;
  exit: (story?: string) => void;
};
const num = (index: number) => String(index + 1).padStart(2, "0");

const scenes = { ...films, ...elsewhere };

function FilmIndex({ close, active }: { close: () => void; active: CinemaId }) {
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    grid.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <section className="film-index" aria-label="Cinema scenes">
      <div className="film-index-head">
        <h2>All scenes</h2>
        <button className="film-pill" type="button" onClick={close}>
          Back to scene
        </button>
      </div>
      <div className="film-grid" ref={grid}>
        {cinemaIds.map((key, index) => (
          <button
            key={key}
            type="button"
            aria-current={key === active ? "true" : undefined}
            onClick={() => {
              close();
              selectFilm(key);
            }}
          >
            <span className="film-mini" style={coverStyle(scenes[key].art)} />
            <span>
              <small>
                {num(index)}
                {!isFilm(key) && " · Elsewhere"}
              </small>
              {scenes[key].title}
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
      {(["aurora", "meteor", "orbit", "shadow", "sun"] as const).map((key, index) => (
        <button type="button" key={key} onClick={() => selectFilm(key)}>
          <span className="film-cover" style={coverStyle(scenes[key].art)} />
          <span className="film-cover-title">
            {["Follow the aurora", "Meteors", "Orbit", "Eclipse", "Sun Watch"][index]}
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

function Notes({ id, p, exit, close }: { id: CinemaId; p: number; exit: Props["exit"]; close: () => void }) {
  const navigation = useStoryNavigation();
  const evidence = isFilm(id) ? filmEvidence(id, p) : undefined;
  const same = evidence?.story === navigation?.active;
  const unavailable = evidence && !same ? navigation?.unavailable(evidence.story) : null;
  const description = !isFilm(id)
    ? elsewhere[id].note
    : id === "discover"
      ? "Pick a cover to start an illustrated story. Open All scenes to see the entire collection."
      : id === "ambient"
        ? "This polar view uses rendered clouds and city lights. Hide the controls and tap anywhere to bring them back."
        : "Each postcard uses an illustration of the northern lights. Saving a postcard creates a JPEG on this device.";
  return (
    <section className="film-notes" aria-label="Scene notes">
      <small>
        {isFilm(id) ? "Illustrated scene" : "Elsewhere"} · {num(cinemaIds.indexOf(id))}
      </small>
      <h2>{scenes[id].title}</h2>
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
  const quiet = panel === "quiet";
  const overlay = quiet ? null : panel;
  const setQuiet = (hide: boolean) => setPanel(hide ? "quiet" : null);
  const { phone, scale } = size;
  const playback = usePlayback(isFilm(id) ? id : null, !!overlay);
  const { p, seek } = playback;
  const film = scenes[id],
    index = cinemaIds.indexOf(id);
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
    stage.current!.inert = !!overlay;
    const target = overlay
      ? root.current?.querySelector<HTMLElement>(".film-index-head button,.film-notes button:not(:disabled)")
      : (activeTrigger.current ?? stage.current);
    target?.focus({ preventScroll: true });
  }, [overlay]);
  function changeScene(direction: number) {
    selectFilm(cinemaIds[(index + direction + cinemaIds.length) % cinemaIds.length]);
  }
  function scrub(event: PointerEvent<HTMLDivElement>) {
    const pad = event.currentTarget;
    const box = pad.getBoundingClientRect();
    seek(((event.clientX - box.left) / scale - (phone ? 38 : 645)) / (phone ? 314 : 675));
  }
  const group = !isFilm(id)
    ? "Elsewhere"
    : index < 8
      ? "After Dark"
      : index < 15
        ? "Earth in Motion"
        : "Observatory";
  const open = (name: CinemaPanel, button: HTMLElement) => {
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
        if (
          panel ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.target instanceof HTMLInputElement
        )
          return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          changeScene(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div
        className={"film-stage" + (phone ? " is-phone" : "")}
        data-film={id}
        ref={stage}
        role="group"
        tabIndex={-1}
        aria-label={film.title}
      >
        {!quiet && (
          <header className="film-bar">
            <button type="button" aria-label="Close Cinema" className="film-home" onClick={() => exit()}>
              <span aria-hidden="true">‹</span>
              <WordmarkSymbol className="film-symbol" />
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
                <path
                  d="M1 1h5v5H1zm9 0h5v5h-5zM1 10h5v5H1zm9 0h5v5h-5z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
              {num(index)} / {cinemaIds.length}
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
        )}
        {isFilm(id) ? (
          <>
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
                {id === "ambient" ? (
                  <div className="film-place film-latitude">High Arctic · Night side</div>
                ) : id === "share" ? (
                  <Postcard image={sky} />
                ) : (
                  <div className="film-intro">
                    <div className="film-place">{films[id].kicker}</div>
                    <h2>{films[id].heading}</h2>
                    <p>{films[id].description}</p>
                  </div>
                )}
                {id === "discover" && <Discover />}
                {id === "time" && (
                  <button
                    className="film-era"
                    type="button"
                    onClick={(event) => open("notes", event.currentTarget)}
                  >
                    <span>{films[id].steps[chapter]}</span>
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
          </>
        ) : (
          <Elsewhere id={id} phone={phone} paused={!!overlay} quiet={quiet} setQuiet={setQuiet} />
        )}
      </div>
      {overlay && (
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
