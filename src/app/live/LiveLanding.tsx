import { useLayoutEffect, useRef, useState } from "react";
import type { ObservatoryProps } from "../observatoryProps";
import { geographicCoordinates } from "../../globe/orbitReadout";
import { setSolarOffsetMinutes } from "../../globe/landingSolarClock";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { pushFilm } from "../film/filmLocation";
import { Wordmark } from "../Wordmark";
import { useLiveTour } from "./useLiveTour";
import { utc, type LiveMoment } from "./moment";
import "./live.css";

type Panel = "reading" | "lighting" | "menu" | "stories";
interface Props {
  app: ObservatoryProps;
  moment: LiveMoment;
  hold: () => void;
  release: () => void;
  full: () => void;
}

function Playback({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
      <path d={playing ? "M5 4h5v16H5zM14 4h5v16h-5z" : "M6 4 20 12 6 20Z"} />
    </svg>
  );
}

export function LiveLanding({ app, moment, hold, release, full }: Props) {
  const nav = useStoryNavigation();
  const tour = useLiveTour(app.world, moment, hold, release);
  const { point, mode, playing, index, reduced } = tour;
  const [panel, setPanel] = useState<Panel | null>(null);
  const [offset, setOffset] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const iso = new Date(moment.at).toISOString();
  const coordinates = geographicCoordinates(point);
  const day = new Date(moment.at).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  function open(next: Panel) {
    hold();
    tour.pause();
    setPanel(next);
  }
  function close() {
    dialog.current?.close();
    setPanel(null);
    setOffset(0);
    if (mode === "idle" && index === 0 && !tour.manual) release();
  }
  useLayoutEffect(() => {
    if (panel) dialog.current?.showModal();
  }, [panel]);
  useLayoutEffect(() => {
    setSolarOffsetMinutes(offset);
    return () => setSolarOffsetMinutes(0);
  }, [offset]);
  const report = point.report;

  return (
    <section className="live-opening" id="observatory-intro" tabIndex={-1} aria-label="Meanwhile Live">
      <header className="live-head">
        <Wordmark onHome={tour.exit} />
        <nav aria-label="Observatory">
          <button type="button" onClick={(e) => nav?.explore(e.currentTarget)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
            </svg>
            Explore
          </button>
          <button type="button" id="live-stories" onClick={() => open("stories")}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M9 4v16M9 12h12" />
            </svg>
            Stories
          </button>
          <button type="button" className="live-menu" aria-label="More options" onClick={() => open("menu")}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 8h18M3 16h18" />
            </svg>
          </button>
        </nav>
      </header>
      <button
        type="button"
        ref={tour.pin}
        hidden
        className="live-pin"
        aria-label={"View reading for " + point.name}
        onClick={() => open("reading")}
      >
        <i />
        <span>{point.tag}</span>
      </button>
      {tour.manual && (
        <button type="button" className="live-return" onClick={() => tour.go(index)}>
          Return to place
        </button>
      )}
      <div className="live-feature">
        <div className="live-when">
          <time dateTime={iso}>
            {day} · {utc(moment.at)}
          </time>
          <span>{moment.recorded ? "Replay" : "Calculated"}</span>
        </div>
        <article aria-live="polite" aria-atomic="true">
          <h2 aria-label={point.name + "."} data-length={point.name.length > 14 ? "long" : "short"}>
            {point.name.replace(" ", "\n")}.
          </h2>
          <p>{point.description}</p>
        </article>
        {mode === "idle" ? (
          <div className="live-actions">
            <button type="button" id="live-start" onClick={tour.toggle}>
              <Playback playing={false} />
              {reduced ? "Step through the tour" : "Play Meanwhile Live"}
            </button>
            <button type="button" onClick={() => open("reading")}>
              {report ? "View report" : "How we know"} <span aria-hidden="true">↗</span>
            </button>
          </div>
        ) : (
          <div className="live-player">
            {!reduced && (
              <button
                type="button"
                id="live-toggle"
                aria-label={playing ? "Pause" : "Resume"}
                onClick={tour.toggle}
              >
                <Playback playing={playing} />
              </button>
            )}
            <button type="button" aria-label="Previous place" onClick={() => tour.go(index - 1)}>
              ←
            </button>
            <span>0{index + 1} / 03</span>
            <button type="button" id="live-next" aria-label="Next place" onClick={() => tour.go(index + 1)}>
              →
            </button>
            <button type="button" onClick={tour.exit}>
              Exit tour
            </button>
          </div>
        )}
      </div>
      <div className="live-places" ref={tour.meter}>
        <p>At the same moment</p>
        <div>
          {moment.stops.map((s, i) => (
            <button type="button" key={i} aria-current={i === index} onClick={() => tour.go(i)}>
              <small>{s.clock}</small>
              <strong>{s.name}</strong>
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="live-solar" onClick={() => open("lighting")}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="6" />
          <path d="M12 6a6 6 0 0 1 0 12Z" fill="currentColor" />
          <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
        </svg>
        Day–night
      </button>
      <footer>
        <span>
          By{" "}
          <a href="https://www.aidenjang.com" target="_blank" rel="noreferrer">
            Aiden Jang
          </a>
        </span>
        <button type="button" onClick={() => open("reading")}>
          Sources & time ↗
        </button>
        <span>{coordinates}</span>
      </footer>
      {panel && (
        <dialog
          className="live-panel"
          ref={dialog}
          data-panel={panel}
          aria-labelledby="live-title"
          onCancel={close}
          onClick={(e) => {
            if (e.target === dialog.current) close();
          }}
        >
          <div>
            <button type="button" className="live-close" aria-label="Close" onClick={close}>
              ×
            </button>
            {panel === "reading" && (
              <>
                <small>{point.source}</small>
                <h2 id="live-title">{point.name}</h2>
                <p>
                  {coordinates}
                  <br />
                  {day} · {iso.slice(11, 19)} UTC
                </p>
                <p>{point.note}</p>
                {report && app.discoveries.quake?.key === report && (
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      app.discoveries.inspect(report);
                    }}
                  >
                    Open earthquake report ↗
                  </button>
                )}
                <p>
                  All three places share this instant. Solar positions are calculated from the time and
                  geographic coordinates.
                </p>
              </>
            )}
            {panel === "lighting" && (
              <>
                <small>Day–night</small>
                <h2 id="live-title">Move the light.</h2>
                <output>{utc(moment.at + offset * 60000)}</output>
                <input
                  type="range"
                  aria-label="Day–night time"
                  aria-valuetext={utc(moment.at + offset * 60000)}
                  value={offset}
                  min="-360"
                  max="360"
                  step="1"
                  onChange={(e) => setOffset(e.currentTarget.valueAsNumber)}
                />
                <p>Only the lighting changes. Close to restore the original time.</p>
              </>
            )}
            {panel === "stories" && (
              <>
                <small>Stories</small>
                <h2 id="live-title">Earth, ocean & sky.</h2>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    nav?.browse(true);
                  }}
                >
                  All stories
                </button>
                <button
                  type="button"
                  disabled={!app.ready || app.pacific.loading}
                  onClick={() => {
                    close();
                    app.pacific.open(document.getElementById("live-stories")!);
                  }}
                >
                  Through the Pacific
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    pushFilm("aurora", "live-stories");
                  }}
                >
                  Illustrated films
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    nav?.openEntrance("night");
                  }}
                >
                  After Dark
                </button>
              </>
            )}
            {panel === "menu" && (
              <>
                <small>Observatory</small>
                <h2 id="live-title">Explore.</h2>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    nav?.openEntrance("live");
                  }}
                >
                  Earth · Live layers
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    nav?.openEntrance("depth");
                  }}
                >
                  Below the Surface
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    nav?.openEntrance("night");
                  }}
                >
                  After Dark
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    full();
                  }}
                >
                  Open full observatory
                </button>
                <p>
                  Find places, saved views and feed status there. Switch back to Meanwhile Live in View
                  options.
                </p>
                <a href="https://accounts.aidenjang.com/privacy#legal-cookies-and-analytics">Privacy</a>
                <a href="https://accounts.aidenjang.com/terms">Terms</a>
              </>
            )}
          </div>
        </dialog>
      )}
    </section>
  );
}
