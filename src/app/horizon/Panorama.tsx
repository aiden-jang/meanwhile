import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { earthStories } from "../earth-stories/catalogue";
import { useStoryClock } from "../earth-stories/useStoryClock";
import { useStoryCompletion } from "../journeys/useStoryCompletion";
import { useStorySession } from "../observations/StorySession";
import { exposure, fraction, localTime, momentAt, type Horizon, type HorizonProps } from "./horizon";
import { useLandscape } from "./useLandscape";
import { FieldNotes, useModal } from "./FieldNotes";
import "./panorama.css";

export function Panorama({
  story,
  onClose,
  closeLabel,
  onView,
  map,
  onMap,
}: HorizonProps & { story: Horizon }) {
  const modal = useModal();
  const { initial, remember } = useStorySession();
  const [index, select] = useState(() =>
    Math.max(
      0,
      story.views.findIndex((v) => v.id === initial?.choice),
    ),
  );
  const view = story.views[index]!;
  const sun = story.id === "midnight";
  const [compare, setCompare] = useState(initial?.chapter === (sun ? "path" : "single"));
  const [notes, showNotes] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const waiting = useRef(true);
  const drag = useRef<{ id: number; x: number; from: number; width: number }>();
  const last = (view.end - view.start) / 60000;
  const [start] = useState(
    () =>
      last *
      fraction(view, initial?.at, matchMedia("(prefers-reduced-motion: reduce)").matches ? story.still : 0),
  );
  const clock = useStoryClock(
    last + 1,
    start,
    waiting,
    initial?.at !== undefined,
    true,
    story.duration,
    undefined,
    "panorama",
  );
  const p = clock.position / last;
  const { canvas, marker, ready } = useLandscape(story, index, p, compare, waiting);
  const at = momentAt(view, p);
  const local = useMemo(() => localTime(view.zone), [view.zone]);
  const title = earthStories[story.id].title;
  const chapter = sun ? (compare ? "path" : "plain") : compare ? "single" : "trails";
  const { label, caption, detail } = story.read(index, p, compare);
  const time = local.time(at);
  const reading = sun ? label + " elevation" : compare ? "Single frame" : exposure(p) + " exposure";
  const end = p >= 1;
  useStoryCompletion(ready && end && !clock.playing);

  useLayoutEffect(() => {
    if (ready)
      onView({
        kind: "observation",
        frame: { at: view.start },
        target: { lat: view.lat, lon: view.lon, zoom: 1 },
        holdGeography: true,
        showPlateBoundaries: false,
        image: null,
        capture: false,
      });
  }, [onView, ready, view]);
  useLayoutEffect(() => {
    if (map) onMap(false);
  }, [map, onMap]);
  useLayoutEffect(() => {
    if (ready) remember?.({ choice: view.id, at, chapter, map: false });
  }, [ready, remember, view, at, chapter]);

  const choices = sun ? [1, 0, 2] : [0, 1];
  return (
    <dialog
      ref={modal}
      aria-labelledby="panorama-title"
      className="panorama"
      data-story={story.id}
      data-quiet={quiet}
      onCancel={(e) => {
        e.preventDefault();
        if (quiet) setQuiet(false);
        else onClose();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (notes || e.altKey || e.metaKey || e.ctrlKey || e.target instanceof HTMLInputElement) return;
        if (e.key === " " && e.target === modal.current) {
          e.preventDefault();
          clock.toggle();
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          clock.seek(clock.position + (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 60 : 10));
        }
      }}
    >
      <canvas
        className="panorama-sky"
        ref={canvas}
        role="img"
        aria-label={title + " over " + view.place + ". " + caption}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0 || quiet || !ready) return;
          const surface = e.currentTarget;
          surface.setPointerCapture(e.pointerId);
          clock.pause();
          drag.current = { id: e.pointerId, x: e.clientX, from: clock.position, width: surface.clientWidth };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d?.id === e.pointerId) clock.seek(d.from + (last * (e.clientX - d.x)) / d.width);
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = undefined;
        }}
      />
      <div className="panorama-overlay" aria-hidden={quiet}>
        <div className="panorama-mark" ref={marker} aria-hidden="true">
          <span>{label}</span>
        </div>
        <header className="panorama-header">
          <nav aria-label="Story controls">
            <button type="button" tabIndex={quiet ? -1 : 0} aria-label={closeLabel} onClick={onClose}>
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path d="M20 12H4m7-7-7 7 7 7" />
              </svg>
              Back
            </button>
            <button
              type="button"
              tabIndex={quiet ? -1 : 0}
              onClick={() => {
                modal.current?.focus();
                setQuiet(true);
              }}
              aria-label="Hide controls"
              title="Hide controls"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5" />
              </svg>
            </button>
            <button
              type="button"
              tabIndex={quiet ? -1 : 0}
              aria-haspopup="dialog"
              onClick={() => {
                clock.pause();
                showNotes(true);
              }}
            >
              Field notes
            </button>
          </nav>
          <h1 id="panorama-title">{title}</h1>
          <p>
            {view.place} <span>·</span> {local.date(at)}
          </p>
        </header>
        <footer className="panorama-deck">
          <div className="panorama-caption">
            <p>{ready ? caption : "Opening the sky…"}</p>
            <span>{detail}</span>
          </div>
          <div className="panorama-options">
            <div role="group" aria-label={story.group}>
              {choices.map((i) => (
                <button
                  type="button"
                  key={i}
                  tabIndex={quiet ? -1 : 0}
                  aria-pressed={i === index}
                  onClick={() => {
                    clock.pause();
                    select(i);
                  }}
                >
                  {story.views[i]!.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              tabIndex={quiet ? -1 : 0}
              aria-pressed={compare}
              onClick={() => setCompare(!compare)}
            >
              <svg
                width="20"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
                viewBox="0 0 20 18"
                aria-hidden="true"
              >
                {sun ? (
                  <>
                    <path d="M1 4q9 16 18 0" strokeDasharray="2 2" />
                    <circle cx="10" cy="12" r="2" fill="currentColor" />
                  </>
                ) : (
                  <>
                    <circle cx="10" cy="9" r="1" />
                    <path d="M10 2a7 7 0 0 0-7 7m7 7a7 7 0 0 0 7-7M6 9a4 4 0 0 0 4 4m4-4a4 4 0 0 0-4-4" />
                  </>
                )}
              </svg>
              {compare ? story.compareOff : story.compare}
            </button>
          </div>
          <div className="panorama-playback">
            <button
              type="button"
              tabIndex={quiet ? -1 : 0}
              className="panorama-play"
              aria-label={clock.playing ? "Pause" : end ? "Replay" : "Play"}
              onClick={clock.toggle}
              disabled={!ready}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                {clock.playing ? (
                  <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                ) : end ? (
                  <path d="M4 11a8 8 0 1 1 1 5M4 5v6h6" stroke="currentColor" strokeWidth="2" fill="none" />
                ) : (
                  <path d="M7 4l13 8-13 8z" />
                )}
              </svg>
            </button>
            <div className="panorama-time">
              {time}
              <small>{reading}</small>
            </div>
            <div className="panorama-rail" style={{ "--played": 100 * p + "%" } as CSSProperties}>
              <input
                type="range"
                aria-label="Local time"
                tabIndex={quiet ? -1 : 0}
                min="0"
                max={last}
                step="1"
                value={Math.round(clock.position)}
                aria-valuetext={time + ", " + reading}
                onPointerDown={clock.pause}
                onChange={(e) => clock.seek(e.currentTarget.valueAsNumber)}
              />
              <span>{local.time(view.start)}</span>
              <span>{local.time(view.end)}</span>
            </div>
          </div>
        </footer>
      </div>
      {quiet && (
        <button
          type="button"
          className="panorama-return"
          aria-label="Show controls"
          onClick={() => setQuiet(false)}
        />
      )}
      {notes && (
        <FieldNotes
          id={story.id}
          place={view.place}
          instant={local.date(at) + " · " + time}
          reading={reading}
          onDismiss={() => showNotes(false)}
        />
      )}
    </dialog>
  );
}
