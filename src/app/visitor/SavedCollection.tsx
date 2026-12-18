import { pressureAt, stations, timeIso, timeLabel } from "../tonga/tongaTimeline";
import { SavedCoastPrint } from "./SavedCoastPrint";
import { savedCoastScan } from "./savedCoastScan";
import { keptFlashStep } from "../megaflash/flashMoment";
import { lazy, Suspense, useId, useLayoutEffect, useRef, useState } from "react";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { returnStormTrack } from "../storm/stormReturn";
import { restoreCollection } from "./collectionReturn";
import { visitEvidence } from "./visitEvidence";
import { EvidenceCard } from "./EvidenceCard";
import { savedVisitKey, type Visit } from "./library";
import { useHazardReports } from "./HazardReports";
import { hazardNames, reportTime } from "./hazardReport";

const SavedFlashPrint = lazy(() =>
  import("../megaflash/SavedFlashPrint").then(({ SavedFlashPrint }) => ({ default: SavedFlashPrint })),
);

const noteDrafts = new Map<string, string>();

function SavedExample() {
  const station = stations.find(({ id }) => id === "SFO");
  if (!station) return null;
  const pressure = pressureAt(station, station.peak);
  if (pressure === null) return null;
  const iso = timeIso(station.peak);
  const date = new Date(iso).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return (
    <div className="saved-example">
      <span>Example · Tonga’s shockwave</span>
      <strong>{station.name}</strong>
      <div>{pressure.toFixed(2)} hPa</div>
      <small>
        <time dateTime={iso}>
          {date} · {timeLabel(station.peak)} UTC
        </time>{" "}
        · ASOS
      </small>
    </div>
  );
}

function KeptItem({ visit, onClose, returned }: { visit: Visit; onClose: () => void; returned: boolean }) {
  const navigation = useStoryNavigation()!;
  const evidence = visitEvidence(visit);
  const key = savedVisitKey(visit);
  const savedNote = visit.note ?? visit.observation?.note ?? "";
  const [draft, setDraft] = useState(() => noteDrafts.get(key));
  const note = draft ?? savedNote;
  const [noteStatus, setNoteStatus] = useState("");
  const hasDraft = note !== savedNote;
  const [exporting, setExporting] = useState(false);
  const [status, setStatus] = useState("");
  const noteId = useId();
  const coast = savedCoastScan(visit);
  const flash = keptFlashStep(visit.position.moment);
  const reopen = () => {
    const moment = visit.position.moment;
    const reading =
      flash !== undefined && moment
        ? { ...visit, position: { ...visit.position, moment: { ...moment, chapter: "optical" } } }
        : visit;
    navigation.resume(reading, `saved-entry-${key}`);
    onClose();
  };
  const card = (
    <EvidenceCard
      evidence={evidence}
      title={
        <button
          type="button"
          className="kept-reopen"
          aria-label="Reopen this moment"
          id={`saved-entry-${key}`}
          disabled={!!navigation.unavailable(visit.id)}
          onClick={reopen}
        >
          <span>{evidence.title}</span>
          <small>Reopen</small>
        </button>
      }
    />
  );
  return (
    <div className="kept-item" data-returned={returned || undefined}>
      {coast ? (
        <SavedCoastPrint
          scan={coast}
          id={`saved-entry-${key}`}
          reopen={reopen}
          disabled={!!navigation.unavailable(visit.id)}
        />
      ) : flash !== undefined ? (
        <Suspense
          fallback={
            <article aria-busy="true" className="kept-evidence">
              <h3>{evidence.title}</h3>
              <p>{evidence.reading}</p>
              <p role="status">Loading the optical print…</p>
            </article>
          }
        >
          <SavedFlashPrint
            step={flash}
            evidence={evidence}
            id={`saved-entry-${key}`}
            onOpen={reopen}
            disabled={!!navigation.unavailable(visit.id)}
          />
        </Suspense>
      ) : (
        card
      )}
      <details className="kept-note" id={`saved-note-${key}`}>
        <summary>
          {note ? "Your note" : "Add a thought (optional)"}
          {hasDraft && <span className="note-draft"> · Unsaved draft</span>}
        </summary>
        <label htmlFor={noteId}>What did you notice?</label>
        <textarea
          id={noteId}
          rows={3}
          maxLength={280}
          value={note}
          onChange={(event) => {
            const value = event.currentTarget.value;
            setDraft(value === savedNote ? undefined : value);
            setNoteStatus("");
            if (value === savedNote) noteDrafts.delete(key);
            else noteDrafts.set(key, value);
          }}
        />
        <button
          type="button"
          aria-disabled={!hasDraft}
          onClick={async () => {
            if (!hasDraft) return;
            const value = note.trim();
            const saved = await navigation.library.editNote(key, value);
            setNoteStatus(saved ? "Note saved." : "Couldn’t save this note.");
            if (saved && noteDrafts.get(key)?.trim() === value) {
              setDraft(undefined);
              noteDrafts.delete(key);
            }
          }}
        >
          Save note
        </button>
        <span className="note-draft" role="status">
          {noteStatus || (hasDraft ? "Draft stays here while this tab is open." : "")}
        </span>
        <small>Only on this device. Notes are excluded from exported cards.</small>
      </details>
      <div className="kept-actions">
        <button
          type="button"
          disabled={exporting}
          onClick={async () => {
            setExporting(true);
            setStatus("");
            try {
              const { exportEvidence } = await import("./exportEvidence");
              await exportEvidence(evidence);
              setStatus("Evidence card downloaded.");
            } catch {
              setStatus("Couldn’t create the card. Your saved observation is still here.");
            } finally {
              setExporting(false);
            }
          }}
        >
          {exporting ? "Preparing card…" : "Download card"}
        </button>
        <button
          type="button"
          onClick={() => {
            noteDrafts.delete(key);
            navigation.library.remove(key);
            requestAnimationFrame(() =>
              document.querySelector<HTMLElement>(".saved-collection h2")?.focus({ preventScroll: true }),
            );
          }}
          aria-label={`Remove saved ${evidence.title}`}
        >
          Remove
        </button>
      </div>
      <p role="status">{status}</p>
    </div>
  );
}

function SavedReports({ onClose, returned }: { onClose: () => void; returned: string | undefined }) {
  const reports = useHazardReports();
  const feedback = useRef<HTMLDivElement>(null);
  if (!reports.saved.length && !reports.canUndo) return null;
  return (
    <section aria-label="Saved reports" className="saved-reports">
      {reports.saved.map((report) => {
        const id = `saved-entry-report-${encodeURIComponent(report.key)}`;
        const kind = hazardNames[report.kind];
        const attribution = `${report.source} · ${reportTime(report)}`;
        const label = `${report.title} · ${kind} · ${attribution}`;
        return (
          <div key={report.key} className="saved-report" data-returned={returned === id || undefined}>
            <button
              type="button"
              id={id}
              onClick={() => {
                reports.openSaved(report, id);
                onClose();
              }}
            >
              <span className="sr-only">Open saved report </span>
              <small>{kind}</small>
              <strong>
                {report.title}
                <span aria-hidden="true">&nbsp;→</span>
              </strong>
              <span>{report.value}</span>
              <small>{attribution}</small>
            </button>
            <button
              type="button"
              aria-label={`Remove saved report ${label}`}
              onClick={async () => {
                await reports.remove(report.key);
                feedback.current?.focus();
              }}
            >
              Remove
            </button>
          </div>
        );
      })}
      <div className="saved-feedback" ref={feedback} tabIndex={-1}>
        <span role="status">{reports.noticeKey === null && reports.notice}</span>
        {reports.canUndo && (
          <button
            type="button"
            onClick={async () => {
              await reports.undo();
              feedback.current?.focus();
            }}
          >
            Undo
          </button>
        )}
      </div>
    </section>
  );
}

export function SavedCollection({ onClose }: { onClose: () => void }) {
  const navigation = useStoryNavigation();
  const reports = useHazardReports();
  const restore = navigation?.restoredCollection;
  const feedback = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!restore) return;
    const panel = document.getElementById("saved-observations");
    const restorePosition = () => {
      restoreCollection(restore);
      if (restore.focus.startsWith("saved-entry-katrina:")) returnStormTrack(restore.focus);
    };
    if (panel instanceof HTMLDialogElement && !panel.open) {
      const id = requestAnimationFrame(restorePosition);
      return () => cancelAnimationFrame(id);
    }
    restorePosition();
  }, [restore]);
  if (!navigation) return null;
  const { library } = navigation;
  return (
    <>
      <SavedReports onClose={onClose} returned={restore?.focus} />
      {!library.saved.length && !reports.saved.length && (
        <div className="saved-empty">
          <SavedExample />
          <p>Save a report or keep a reading to return to the same place and time.</p>
          <button
            type="button"
            onClick={() => {
              onClose();
              navigation.browse();
            }}
          >
            Browse stories
          </button>
        </div>
      )}
      <div className="saved-evidence-list">
        {library.saved.map((visit) => (
          <KeptItem
            key={savedVisitKey(visit)}
            visit={visit}
            onClose={onClose}
            returned={restore?.focus === `saved-entry-${savedVisitKey(visit)}`}
          />
        ))}
      </div>
      <div className="saved-feedback" ref={feedback} tabIndex={-1}>
        <span role="status">{library.notice}</span>
        {library.canUndo && (
          <button
            type="button"
            onClick={() => {
              library.undo();
              feedback.current?.focus({ preventScroll: true });
            }}
          >
            Undo
          </button>
        )}
      </div>
      {library.recent.length > 0 && (
        <details className="saved-recent" id="saved-recent-journeys">
          <summary>Recent visits</summary>
          {library.recent.map((visit) => (
            <button
              type="button"
              id={`saved-entry-recent-${visit.id}`}
              key={visit.id}
              disabled={!!navigation.unavailable(visit.id)}
              onClick={() => {
                navigation.resume(visit, `saved-entry-recent-${visit.id}`, true);
                onClose();
              }}
            >
              {visitEvidence(visit).title}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              library.clearRecent();
              feedback.current?.focus({ preventScroll: true });
            }}
          >
            Clear recent visits
          </button>
        </details>
      )}
    </>
  );
}
