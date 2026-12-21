import { type ReactNode, useCallback, useLayoutEffect, useRef, useState } from "react";
import type { PassageCamera } from "../tonga/passageSurface";
import { geographicCoordinates } from "../../globe/orbitReadout";
import { Wordmark } from "../Wordmark";
import { ShareDay } from "./ShareDay";
import { Playback, momentIcons } from "./MomentActions";
import { utc, editionDate } from "./moment";
import { useReducedMotion } from "./useLiveTour";
import { useEdition } from "./useEdition";
import type { Edition } from "./edition";
import "./edition.css";

interface Page {
  edition: Edition;
  index: number;
}
export interface DayControls {
  today: Page | null;
  openToday: () => void;
  visit: (index: number) => void;
  closeToday: () => void;
}
export function TodayEntry({ open }: { open: () => void }) {
  return (
    <button type="button" id="today-entry" className="today-entry" onClick={open}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 3v3M3.5 7.5l2 2m13 0 2-2" />
      </svg>
      Earth today
    </button>
  );
}
const symbols = {
  ...momentIcons,
  noon: momentIcons.solar,
  sunset: "M2 17h20M6 21h12M6 17a6 6 0 0 1 12 0M12 2v5m-3-3 3 3 3-3M3 9l2 2m14 0 2-2",
  sunrise: "M2 17h20M6 21h12M6 17a6 6 0 0 1 12 0M12 7V2m-3 3 3-3 3 3M3 9l2 2m14 0 2-2",
};
const icons = {
  right: "M4 12h16m-7-7 7 7-7 7",
  left: "M20 12H4m7-7-7 7 7 7",
  close: "M6 6l12 12M6 18 18 6",
  repeat: "M4 5v6h6M4.5 10a8 8 0 1 1 1 7",
  info: "M12 11v5m0-9v.2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
  down: "m6 9 6 6 6-6",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
        d={icons[name]}
      />
    </svg>
  );
}

interface Props extends Page {
  actions: ReactNode;
  children: ReactNode;
  world: PassageCamera | null;
  visit: DayControls["visit"];
  close: () => void;
}

export function EarthToday({ world, edition, index, visit, close, children, actions }: Props) {
  const { stories, at } = edition;
  const story = stories[index],
    end = index === stories.length;
  const reduced = useReducedMotion();
  const [play, setPlay] = useState(false);
  const [more, setMore] = useState(false);
  const [hover, highlight] = useState(-1);
  const page = useRef<HTMLElement>(null);
  const pause = useCallback(() => setPlay(false), []);
  const playing = !!story && play && !reduced;
  const { markers, meter } = useEdition(world, edition, index, playing, reduced, visit, pause);
  const date = editionDate(at, true);
  useLayoutEffect(() => {
    setMore(false);
    highlight(-1);
    if (!story || reduced) pause();
    page.current?.focus({ preventScroll: true });
  }, [index, story, reduced, pause]);
  // Escape can arrive after the source panel opens but before the next paint.
  useLayoutEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape") {
        if (more) setMore(false);
        else if (story) visit(-1);
        else close();
      } else if (story && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        visit(index + (e.key === "ArrowRight" ? 1 : -1));
      } else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [index, visit, story, more, close]);
  function source() {
    pause();
    setMore((v) => !v);
  }
  function select(i: number) {
    pause();
    visit(i);
  }
  return (
    <section
      ref={page}
      tabIndex={-1}
      aria-label="Earth today"
      id="observatory-intro"
      className={"live-opening edition " + (story ? "day-story" : "day-cover")}
    >
      <header className="live-head">
        <Wordmark onHome={close} />
        <nav aria-label="Daily recap">
          {story && (
            <button type="button" onClick={() => visit(-1)}>
              <Icon name="left" />
              Earth today
            </button>
          )}
          <button type="button" className="day-back" onClick={close}>
            <Icon name="close" />
            Back to Live
          </button>
        </nav>
      </header>
      {stories.map((item, k) =>
        world && (!story || k === index) ? (
          <button
            type="button"
            key={k}
            className={"earth-pin " + (k === hover || story ? "day-lit" : "")}
            ref={(el) => {
              markers.current[k] = el;
            }}
            onMouseEnter={() => highlight(k)}
            onMouseLeave={() => highlight(-1)}
            aria-label={story ? "Source for " + item.name : "Visit " + item.name}
            onClick={() => (story ? source() : select(k))}
          >
            <i />
            <span>{story ? item.tag : item.name}</span>
          </button>
        ) : null,
      )}
      <div className="edition-page" aria-live="polite">
        {!story ? (
          <>
            <div className="day-issue">
              <span />
              {date}
              <small>{reduced ? "3 stories" : "3 stories · 30 sec"}</small>
            </div>
            <h2>{end ? "Today in full." : "Earth today."}</h2>
            <div className="play-row day-cover-actions">
              <button
                type="button"
                className="start-day"
                onClick={() => {
                  setPlay(!reduced);
                  visit(0);
                }}
              >
                {end ? <Icon name="repeat" /> : <Playback playing={false} />}
                {end ? "Replay the day" : reduced ? "Step through the day" : "Play the day"}
              </button>
              <ShareDay edition={edition} />
            </div>
            <div className="day-list">
              {stories.map((v, k) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => select(k)}
                  onMouseEnter={() => highlight(k)}
                  onMouseLeave={() => highlight(-1)}
                  onFocus={() => highlight(k)}
                  onBlur={() => highlight(-1)}
                  data-highlight={hover === k ? "yes" : "no"}
                >
                  <time dateTime={new Date(v.at).toISOString()}>
                    {utc(v.at).slice(0, 5)}
                    <small> UTC</small>
                  </time>
                  <b>
                    <svg className="day-symbol" viewBox="0 0 24 24" aria-hidden="true">
                      <path d={symbols[v.input.kind]} />
                    </svg>
                    {v.row}
                  </b>
                  <Icon name="right" />
                </button>
              ))}
            </div>
            {!end && actions}
            {end && children}
          </>
        ) : (
          <>
            <div className="day-issue">
              <span />
              {utc(story.at)}
              <em />
              {story.name}
            </div>
            <h2>{story.title}</h2>
            <p>{story.body}</p>
            <button type="button" className="day-source" aria-expanded={more} onClick={source}>
              <Icon name="info" />
              {story.source}
              <Icon name="down" />
            </button>
            {more && <p className="day-explain">{story.note}</p>}
            <div className="day-track" ref={meter}>
              {stories.map((v, k) => (
                <button
                  type="button"
                  key={k}
                  aria-label={"Jump to " + v.name}
                  aria-current={k === index}
                  onClick={() => select(k)}
                  data-progress={k < index ? "past" : k === index ? "now" : "next"}
                >
                  <i />
                </button>
              ))}
            </div>
            <div className="day-steps">
              {!reduced && (
                <button
                  type="button"
                  className="day-round"
                  aria-label={playing ? "Pause" : "Play"}
                  onClick={() => {
                    setMore(false);
                    setPlay(!play);
                  }}
                >
                  <Playback playing={playing} />
                </button>
              )}
              <button type="button" aria-label="Previous" onClick={() => visit(index - 1)}>
                <Icon name="left" />
              </button>
              <span>0{index + 1} / 03</span>
              <button type="button" onClick={() => visit(index + 1)}>
                {stories[index + 1]?.name ?? "Finish"}
                <Icon name="right" />
              </button>
            </div>
          </>
        )}
      </div>
      <footer>
        <span>
          By{" "}
          <a href="https://www.aidenjang.com" target="_blank" rel="noreferrer">
            Aiden Jang
          </a>
        </span>
        <span>{story ? date : "Times in UTC"}</span>
        <span>{story ? geographicCoordinates(story) : "Solar position at " + utc(at)}</span>
      </footer>
    </section>
  );
}
