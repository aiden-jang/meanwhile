import { FilmEntry } from "./film/FilmEntry";
import type { MouseEventHandler } from "react";
import { APRIL_ECLIPSE_DAY } from "../geo/aprilEclipse";
import { replayIds, replays, type ReplayId } from "./observations/replays";
import { NOTABLE_DAYS, NOTABLE_NOTE } from "./notableDays";
import { ECLIPSE_DAYS, eclipseMoment } from "./eclipseDays";
import { ArchiveDatePicker } from "./ArchiveDatePicker";
import type { FeedSnapshot } from "./feed";
import type { useArchive } from "./useArchive";
import "./archive-scene.css";

interface Props {
  archive: FeedSnapshot["archive"];
  state: ReturnType<typeof useArchive>;
  onCursor: (at: number) => void;
  watchEclipse: MouseEventHandler<HTMLButtonElement> | string;
  openStory: (id: ReplayId | "kilauea" | "iceberg", trigger: string) => void;
}

export function ArchiveControls({ archive, state, onCursor, watchEclipse, openStory }: Props): JSX.Element {
  const {
    setArchiveDay,
    archiveBusy,
    archiveNote,
    loadedDay,
    newestDay,
    neighbours,
    dayCounts,
    askCounts,
    loadArchive,
    stepDay,
    backToLive,
  } = state;
  const replay = replayIds.find((id) => replays[id].day === loadedDay);
  return (
    <div data-rail="activity" className="archive-controls" aria-busy={archiveBusy}>
      {archive ? (
        <div className="stamp archive-active">
          <div className="archive-picker-heading">
            <strong>Archive</strong>
            <button type="button" id="archive-return" aria-label="back to live" onClick={backToLive}>
              Back to live
            </button>
          </div>
          <p className="archive-status">
            {new Date(archive.from).toISOString().slice(0, 10)} UTC
            {archive.answered && Object.values(archive.answered).some((answer) => !answer || answer.truncated)
              ? " · Partial source coverage"
              : " · Full day"}
          </p>
          {replay && (
            <button
              type="button"
              className="archive-scene-button mt-2 w-full text-left"
              id={`archive-story-${replay}`}
              onClick={() => openStory(replay, `archive-story-${replay}`)}
            >
              {replays[replay].label}
            </button>
          )}
          {loadedDay === "2018-06-04" && (
            <button
              type="button"
              className="archive-scene-button mt-2 w-full text-left"
              id="archive-story-kilauea"
              onClick={() => openStory("kilauea", "archive-story-kilauea")}
            >
              Follow Kīlauea’s lava
            </button>
          )}
          {loadedDay === "2020-12-23" && (
            <button
              type="button"
              className="archive-scene-button mt-2 w-full text-left"
              id="archive-story-iceberg"
              onClick={() => openStory("iceberg", "archive-story-iceberg")}
            >
              Follow iceberg A-68A
            </button>
          )}
          {loadedDay === APRIL_ECLIPSE_DAY && (
            <div className="mt-2">
              {typeof watchEclipse === "string" ? (
                <p className="text-[11px] text-dim">{watchEclipse}</p>
              ) : (
                <button
                  type="button"
                  onClick={watchEclipse}
                  disabled={archiveBusy}
                  className="min-h-10 w-full cursor-pointer border border-hairline bg-deck px-2 text-left text-xs font-semibold text-ink hover:bg-void disabled:opacity-60"
                >
                  Watch eclipse
                </button>
              )}
            </div>
          )}
          {/* Disabled while a day is in flight: two archive loads race, and the second answer is not
                necessarily the second request. */}
          {neighbours ? (
            <div className="archive-day-steps">
              <button type="button" disabled={archiveBusy} onClick={() => stepDay(-1)}>
                ‹ {neighbours.prev}
              </button>
              <button
                type="button"
                disabled={archiveBusy || neighbours.next > newestDay}
                onClick={() => stepDay(1)}
              >
                {neighbours.next} ›
              </button>
            </div>
          ) : null}
          <p className="mt-1 text-[11px] leading-relaxed text-faint">
            NASA supplies archived storms, fires, floods and volcanoes. Aurora forecasts are live only.
          </p>
          {archiveNote && (
            <p role="status" className="mt-1 font-mono text-[10.5px] leading-relaxed text-faint">
              {archiveNote}
            </p>
          )}
          {archive.answered &&
            Object.values(archive.answered).some((answer) => answer === null) &&
            loadedDay && (
              <button
                type="button"
                className="mt-1 min-h-8 cursor-pointer text-xs text-dim underline underline-offset-4 hover:text-ink"
                disabled={archiveBusy}
                onClick={() => void loadArchive(loadedDay)}
              >
                Retry archive sources
              </button>
            )}
        </div>
      ) : null}
      <ArchiveDatePicker state={state} />
      <FilmEntry place="archive" film="time" label="Time Machine" />
      {archiveNote && !archive ? (
        <p role="status" className="mt-1 text-[11px] text-faint">
          {archiveNote}
        </p>
      ) : null}
      {/* Outside the archived/live branch: inside it the list vanished the moment a day loaded, so going
                from one notable day to another meant going back to live and waiting for the feeds. */}
      <details
        className="mt-2"
        onToggle={(e) => {
          if ((e.currentTarget as HTMLDetailsElement).open) askCounts();
        }}
      >
        <summary className="disclose text-[11px] text-faint hover:text-dim">Days worth seeing</summary>
        <div className="mt-1">
          {NOTABLE_DAYS.map((d) => (
            <button
              key={d.day}
              type="button"
              disabled={archiveBusy}
              onClick={() => {
                setArchiveDay(d.day);
                void loadArchive(d.day);
              }}
              aria-label={
                `${d.what}, magnitude ${d.magnitude}, ${d.day}` +
                (typeof dayCounts[d.day] === "number"
                  ? `, ${dayCounts[d.day]!.toLocaleString("en-GB")} events`
                  : "")
              }
              aria-current={loadedDay === d.day ? "true" : undefined}
              className={`-mx-1 flex w-[calc(100%+0.5rem)] cursor-pointer items-baseline gap-2 rounded-[2px] px-1 py-1 text-left transition-colors hover:bg-raised disabled:cursor-default ${
                loadedDay === d.day ? "bg-raised" : ""
              }`}
            >
              <span className="shrink-0 font-mono text-[10.5px] text-faint tabular-nums">{d.day}</span>
              <span className="min-w-0 flex-1 truncate text-[11px] text-dim">{d.what}</span>
              <span className="shrink-0 font-mono text-[10.5px] text-dim tabular-nums">
                M{d.magnitude.toFixed(1)}
              </span>
              <span className="w-[38px] shrink-0 text-right font-mono text-[10.5px] text-faint tabular-nums">
                {dayCounts[d.day] === undefined || dayCounts[d.day] === null
                  ? ""
                  : dayCounts[d.day]!.toLocaleString("en-GB")}
              </span>
            </button>
          ))}
          <p className="mt-1.5 text-[11px] leading-relaxed text-faint">{NOTABLE_NOTE}</p>
        </div>
      </details>
      {/* Sets the cursor as well as the day: a shadow lasts a few hours and an archived day opens at its
                right edge, so loading only the day lands after the thing the row names. The times are checked
                against the geometry in `eclipseDays.test.ts`, because a wrong minute fails silently. */}
      <details className="mt-2">
        <summary className="disclose text-[11px] text-faint hover:text-dim">Eclipses</summary>
        <div className="mt-1">
          {ECLIPSE_DAYS.map((e) => (
            <button
              key={e.day}
              type="button"
              disabled={archiveBusy}
              onClick={() => {
                setArchiveDay(e.day);
                void loadArchive(e.day);
                onCursor(eclipseMoment(e));
              }}
              aria-label={`${e.what}, ${e.kind} eclipse, ${e.day} at ${e.at} UTC`}
              aria-current={loadedDay === e.day ? "true" : undefined}
              className={`-mx-1 flex w-[calc(100%+0.5rem)] cursor-pointer items-baseline gap-2 rounded-[2px] px-1 py-1 text-left text-[11px] transition-colors hover:bg-raised disabled:cursor-default ${
                loadedDay === e.day ? "bg-raised text-ink" : "text-faint"
              }`}
            >
              <span className="w-[62px] shrink-0 font-mono text-[10.5px] tabular-nums">
                {e.day.slice(0, 7)}
              </span>
              <span className="grow">{e.what}</span>
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}
