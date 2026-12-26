import { preloadEarthImages } from "../../globe/earthImages";
import { TourChoices } from "./UpNext";
import "./visits.css";
import type { LiveProps } from "./liveProps";
export type { LiveProps } from "./liveProps";
import { useEarthPins } from "../elsewhere/places/useEarthPins";
import type { View } from "./EarthView";
import { lazy, useLayoutEffect, useRef, useState } from "react";
import { geographicCoordinates } from "../../globe/orbitReadout";
import { setSolarOffsetMinutes } from "../../globe/landingSolarClock";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { LiveLoad } from "./LiveLoad";
import { LiveCover } from "./LiveCard";
import { LiveReading } from "./LiveReading";
import { KeepLive } from "./KeepLive";
import { useLiveShelf, type LiveShelf } from "./useLiveShelf";
import "./live-browse.css";
import { Wordmark } from "../Wordmark";
import { useLiveTour } from "./useLiveTour";
import { utc, editionDate, type LiveMoment } from "./moment";
import "./live.css";
import { TodayEntry, SpinHint, QuickLinks } from "./QuickLinks";
import "./edition.css";
import { LightControl, Playback, Picker, ShareIcon, momentIcons } from "./MomentActions";

import { labels } from "./snapshot";

const DailyRecap = lazy(() => import("./DailyRecap"));
const LiveBrowse = lazy(() => import("./LiveBrowse").then((m) => ({ default: m.LiveBrowse })));
const Studio = lazy(() => import("./Studio").then((m) => ({ default: m.Studio })));
const Paths = lazy(() => import("./paths/Paths"));
const EarthView = lazy(() => import("./EarthView").then((m) => ({ default: m.EarthView })));
type Panel = "share" | "pick" | "reading" | "lighting" | "menu" | "stories" | "saved";
export function LiveLanding(props: LiveProps) {
  const shelf = useLiveShelf();
  const [warming] = useState(() => !props.app.world);
  useLayoutEffect(() => {
    if (warming) return preloadEarthImages();
  }, [warming]);
  const pins = useEarthPins();
  const { favorites } = pins;
  const [view, go] = useState<View>(
    () =>
      props.route ??
      (favorites.length &&
      !props.frozen &&
      !props.today &&
      !props.drawerReturn.current &&
      !props.snapshot.archive
        ? "earth"
        : "home"),
  );
  const origin = useRef("");
  const home = () => {
    if (props.route) props.choose(null);
    go("home");
  };
  if (props.today)
    return (
      <LiveLoad back={props.closeToday}>
        <DailyRecap live={props} shelf={shelf} />
      </LiveLoad>
    );
  if (typeof view === "object" || view === "earth" || view === "replay")
    return (
      <LiveLoad back={home}>
        {typeof view === "object" ? (
          <Paths
            shelf={shelf}
            live={props}
            route={view}
            go={(next) => {
              if (props.route) props.choose(null);
              go(next);
            }}
          />
        ) : (
          <EarthView pins={pins} live={props} shelf={shelf} go={go} replay={view === "replay"} />
        )}
      </LiveLoad>
    );
  return (
    <LiveView
      {...props}
      shelf={shelf}
      go={go}
      origin={origin}
      city={favorites[0] ?? props.app.views.skyCity.city}
      initial={view === "home" ? null : view}
    />
  );
}

function LiveView(
  props: LiveProps & {
    city: LiveProps["app"]["views"]["skyCity"]["city"];
    shelf: LiveShelf;
    go: (v: View) => void;
    origin: { current: string };
    initial: Panel | null;
  },
) {
  const { app, moment, hold, release, choices, choose, capture, shared, startIndex } = props;
  const nav = useStoryNavigation();
  const tour = useLiveTour(app.world, moment, hold, release, startIndex);
  const { point, mode, playing, index, reduced } = tour;
  const [panel, setPanel] = useState<Panel | null>(() => props.drawerReturn.current?.panel ?? props.initial);
  const [offset, setOffset] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  function open(next: Panel, trigger?: HTMLButtonElement) {
    trigger?.focus({ preventScroll: true });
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
    if (panel && !dialog.current?.open) dialog.current?.showModal();
  }, [panel]);
  useLayoutEffect(() => {
    setSolarOffsetMinutes(offset);
    return () => setSolarOffsetMinutes(0);
  }, [offset]);
  function select(next: LiveMoment | null) {
    close();
    tour.exit();
    choose(next);
  }
  function changeView(view: View) {
    close();
    release();
    props.go(view);
  }
  const actions = panel === "pick" || panel === "share";
  const label = (
    <>
      <svg viewBox="0 0 24 24" className="reading-symbol" aria-hidden="true">
        <path d={momentIcons[moment.snapshot.kind]} />
      </svg>
      {shared ? (props.saved ? "Saved moment" : "Shared moment") : labels[moment.snapshot.kind]}
    </>
  );
  const finished = mode === "finished";
  const related = { solar: "sky", quake: "float", aurora: "north", storm: "radar" }[moment.snapshot.kind];
  const browse = panel === "menu" || panel === "stories" || panel === "saved";
  useLayoutEffect(() => {
    if (finished) document.getElementById("live-replay")?.focus();
  }, [finished]);

  return (
    <section
      className="live-opening live-home"
      id="observatory-intro"
      tabIndex={-1}
      aria-label="Meanwhile Live"
    >
      <header className="live-head">
        <Wordmark onHome={tour.exit} />
        <nav aria-label="Observatory">
          {!shared && <TodayEntry open={props.openToday} />}
          <button
            type="button"
            aria-label="Explore"
            className="live-explore"
            onClick={(e) => nav?.explore(e.currentTarget)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
            </svg>
            Explore
          </button>
          <button type="button" id="live-stories" onClick={(e) => open("stories", e.currentTarget)}>
            Stories
          </button>
          <button
            type="button"
            id="live-more"
            className="live-menu"
            aria-label="More options"
            onClick={(e) => open("menu", e.currentTarget)}
          >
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
        onClick={(e) => open("reading", e.currentTarget)}
      >
        <i />
        <span>{point.tag}</span>
      </button>
      {tour.manual && (
        <button type="button" className="live-return" onClick={() => tour.go(index)}>
          Return to place
        </button>
      )}
      {finished && (
        <div className="live-finale">
          <small>03 / 03 · Tour complete</small>
          <h2>
            At the same <br />
            moment.
          </h2>
          <div className="finish-actions">
            <button type="button" id="live-replay" className="live-take" onClick={tour.replay}>
              ↻ Replay tour
            </button>
            <KeepLive shelf={props.shelf} entry={{ snapshot: moment.snapshot, index }} label="Save moment" />
          </div>
          {nav && !nav.unavailable(related) && (
            <LiveCover
              id={related}
              trigger="live-related"
              caption="Explore next"
              show={() => nav.open(related, "live-stories")}
            />
          )}
          <button type="button" onClick={() => (shared ? select(null) : tour.exit())}>
            Back to Live
          </button>
        </div>
      )}
      <div className="live-feature" hidden={finished}>
        <div className="live-when">
          <span>
            {choices.length > 1 || shared || choices[0]?.snapshot.kind !== moment.snapshot.kind ? (
              <button
                type="button"
                className="moment-switch"
                onClick={(e) => open("pick", e.currentTarget)}
                aria-haspopup="dialog"
              >
                {label}
                <svg aria-hidden="true" viewBox="0 0 16 16">
                  <path d="m3 6 5 5 5-5" />
                </svg>
              </button>
            ) : (
              label
            )}
          </span>
          <time dateTime={new Date(moment.at).toISOString()}>
            {editionDate(moment.at)} · {utc(moment.at)}
          </time>
        </div>
        <article aria-live="polite" aria-atomic="true">
          <h2 aria-label={point.name + "."} data-length={point.name.length > 12 ? "long" : "short"}>
            {point.name}.
          </h2>
          <p>{point.description}</p>
        </article>
        {mode === "idle" ? (
          <div className="live-actions">
            <button type="button" id="live-start" onClick={tour.toggle}>
              <Playback playing={false} />
              {reduced ? "Step through the tour" : "Play Meanwhile Live"}
            </button>
            <button type="button" onClick={(e) => open("reading", e.currentTarget)}>
              {index === 0 && moment.snapshot.kind !== "solar" ? "View report" : "How we know"}{" "}
              <span aria-hidden="true">↗</span>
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
            <button
              type="button"
              id="live-next"
              aria-label={index === 2 ? "Finish tour" : "Next place"}
              onClick={() => tour.go(index + 1)}
            >
              →
            </button>
            <button type="button" onClick={tour.exit}>
              Exit tour
            </button>
          </div>
        )}
      </div>
      {!shared && app.world && <SpinHint manual={tour.manual} idle={mode === "idle"} />}
      <TourChoices live={props} city={props.city} go={changeView} tour={tour} />
      <button type="button" className="live-solar" onClick={(e) => open("lighting", e.currentTarget)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="6" />
          <path d="M12 6a6 6 0 0 1 0 12Z" fill="currentColor" />
          <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
        </svg>
        Day–night
      </button>
      <button
        type="button"
        className="moment-share"
        aria-label="Share this moment"
        aria-haspopup="dialog"
        onClick={(e) => open("share", e.currentTarget)}
      >
        <ShareIcon />
        Share
      </button>
      {shared && !finished && (
        <button type="button" className="moment-latest" onClick={() => select(null)}>
          ↩ Back to Live
        </button>
      )}
      <footer>
        {!shared && mode === "idle" && (
          <QuickLinks go={changeView} city={props.city.name} origin={props.origin} blocked={!!panel} />
        )}
        <span className="live-location">{geographicCoordinates(point)}</span>
        <span>
          By{" "}
          <a href="https://www.aidenjang.com" target="_blank" rel="noreferrer">
            Aiden Jang
          </a>
        </span>
        <button type="button" onClick={(e) => open("reading", e.currentTarget)}>
          Sources & time ↗
        </button>
      </footer>
      {panel && (
        <dialog
          className={actions ? "moment-panel" : browse || panel === "reading" ? "live-drawer" : "live-panel"}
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
            {panel === "pick" && <Picker choices={choices} current={moment} select={select} />}

            {panel === "reading" && (
              <LiveReading live={props} shelf={props.shelf} index={index} close={close} />
            )}
            {panel === "lighting" && (
              <>
                <LightControl at={moment.at} offset={offset} setOffset={setOffset} />
                {!props.snapshot.archive && (
                  <button className="live-take" onClick={() => changeView("replay")}>
                    Play 24 hours →
                  </button>
                )}
              </>
            )}
            {(browse || panel === "share") && (
              <LiveLoad key={panel} inline>
                {panel === "share" ? (
                  <Studio live={{ moment, index, capture, city: app.views.skyCity.city }} />
                ) : (
                  <LiveBrowse
                    panel={panel}
                    live={props}
                    go={changeView}
                    shelf={props.shelf}
                    open={open}
                    close={close}
                  />
                )}
              </LiveLoad>
            )}
          </div>
        </dialog>
      )}
    </section>
  );
}
