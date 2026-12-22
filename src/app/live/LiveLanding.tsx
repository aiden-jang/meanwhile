import { useEarthPins } from "../elsewhere/places/useEarthPins";
import type { View } from "./EarthView";
import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react";
import type { ObservatoryProps } from "../observatoryProps";
import { geographicCoordinates } from "../../globe/orbitReadout";
import { setSolarOffsetMinutes } from "../../globe/landingSolarClock";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import type { Feed } from "../feed";
import type { FeedStatus } from "../feedStatus";
import type { HazardLayers } from "../useHazardLayers";
import type { useLiveMoment } from "./useOpening";
import { LiveBrowse } from "./LiveBrowse";
import { LiveCover } from "./LiveCard";
import { LiveReading } from "./LiveReading";
import { KeepLive } from "./KeepLive";
import { useLiveShelf, type LiveShelf } from "./useLiveShelf";
import "./live-browse.css";
import { Wordmark } from "../Wordmark";
import { useLiveTour } from "./useLiveTour";
import { utc, editionDate, type LiveMoment } from "./moment";
import "./live.css";
import { EarthToday, TodayEntry, type DayControls } from "./EarthToday";
import { LightControl, Playback, Picker, ShareIcon, type Capture } from "./MomentActions";
import { Studio } from "./Studio";
import { LocalSky } from "./LocalSky";
import { labels } from "./snapshot";

const EarthView = lazy(() => import("./EarthView").then((m) => ({ default: m.EarthView })));
type Panel = "share" | "pick" | "reading" | "lighting" | "menu" | "stories" | "saved";
export interface LiveProps
  extends
    DayControls,
    Pick<
      ReturnType<typeof useLiveMoment>,
      "setDisplayTime" | "drawerReturn" | "restoreEntry" | "frozen" | "saved"
    > {
  feeds: FeedStatus;
  snapshot: ReturnType<Feed["snapshot"]>;
  store: Feed["store"];
  retry: HazardLayers["retry"];
  retryQuake: Feed["retry"];
  app: ObservatoryProps;
  choices: LiveMoment[];
  choose: (next: LiveMoment | null) => void;
  capture: Capture;
  shared: boolean;
  startIndex: number;
  moment: LiveMoment;
  hold: () => void;
  release: () => void;
  full: () => void;
}

export function LiveLanding(props: LiveProps) {
  const shelf = useLiveShelf();
  const { favorites } = useEarthPins();
  const [view, go] = useState<View>(() =>
    favorites.length &&
    !props.frozen &&
    !props.today &&
    !props.drawerReturn.current &&
    !props.snapshot.archive
      ? "earth"
      : "home",
  );
  if (props.today)
    return (
      <EarthToday
        actions={
          <div className="shared-note">
            {props.frozen && <span>{props.saved ? "Saved" : "Shared"} recap · Original readings</span>}
            <KeepLive entry={props.today.edition} shelf={shelf} label="Save day" />
            {props.frozen && (
              <button type="button" onClick={props.openToday}>
                Today →
              </button>
            )}
          </div>
        }
        {...props.today}
        world={props.app.world}
        visit={props.visit}
        close={props.closeToday}
      >
        <LocalSky
          world={props.app.world}
          preference={props.app.views.skyCity}
          forecast={props.app.aurora.localForecast}
        />
      </EarthToday>
    );
  if (view === "earth" || view === "replay")
    return (
      <Suspense
        fallback={
          <section className="live-opening">
            <button onClick={() => go("home")}>Back to Live</button>
          </section>
        }
      >
        <EarthView live={props} shelf={shelf} go={go} replay={view === "replay"} />
      </Suspense>
    );
  return <LiveView {...props} shelf={shelf} go={go} initial={view === "home" ? null : view} />;
}

function LiveView(props: LiveProps & { shelf: LiveShelf; go: (v: View) => void; initial: Panel | null }) {
  const { app, moment, hold, release, choices, choose, capture, shared, startIndex } = props;
  const nav = useStoryNavigation();
  const tour = useLiveTour(app.world, moment, hold, release, startIndex);
  const { point, mode, playing, index, reduced } = tour;
  const [panel, setPanel] = useState<Panel | null>(() => props.drawerReturn.current?.panel ?? props.initial);
  const [offset, setOffset] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const iso = new Date(moment.at).toISOString();
  const coordinates = geographicCoordinates(point);
  const day = editionDate(moment.at);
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
  const label = shared ? (props.saved ? "Saved moment" : "Shared moment") : labels[moment.snapshot.kind];
  const finished = mode === "finished";
  const related = { solar: "sky", quake: "float", aurora: "north", storm: "radar" }[moment.snapshot.kind];
  const browse = panel === "menu" || panel === "stories" || panel === "saved";
  useLayoutEffect(() => {
    if (finished) document.getElementById("live-replay")?.focus();
  }, [finished]);

  return (
    <section className="live-opening" id="observatory-intro" tabIndex={-1} aria-label="Meanwhile Live">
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
          <button type="button" id="live-stories" onClick={() => open("stories")}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M9 4v16M9 12h12" />
            </svg>
            Stories
          </button>
          <button
            type="button"
            id="live-more"
            className="live-menu"
            aria-label="More options"
            onClick={() => open("menu")}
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
          <time dateTime={iso}>
            {day} · {utc(moment.at)}
          </time>
          <span>
            {choices.length > 1 || shared || choices[0]?.snapshot.kind !== moment.snapshot.kind ? (
              <button
                type="button"
                className="moment-switch"
                onClick={() => open("pick")}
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
      <div className="live-places" hidden={finished} ref={tour.meter}>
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
      <button
        type="button"
        className="moment-share"
        aria-label="Share this moment"
        aria-haspopup="dialog"
        onClick={() => open("share")}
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
            {panel === "share" && <Studio live={{ moment, index, capture, city: app.views.skyCity.city }} />}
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
            {browse && (
              <LiveBrowse
                key={panel}
                panel={panel}
                live={props}
                go={changeView}
                shelf={props.shelf}
                open={open}
                close={close}
              />
            )}
          </div>
        </dialog>
      )}
    </section>
  );
}
