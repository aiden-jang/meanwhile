import { Downloads } from "./Downloads";
import { savedReading, storyReading, hazardReading } from "./offlineReadings";
import { useState } from "react";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { useHazardReports } from "../visitor/HazardReports";
import { savedVisitKey } from "../visitor/library";
import { visitNote } from "../visitor/VisitShelf";
import { storyById } from "../storyIndex";
import { editionDate, snapshotMoment, utc } from "./moment";
import { labels } from "./snapshot";
import { Shot } from "./LiveCard";
import type { LiveShelf } from "./useLiveShelf";
import type { LiveProps } from "./LiveLanding";
export function Saved({
  live,
  shelf,
  close,
  browse,
  leave,
  count,
}: {
  live: LiveProps;
  shelf: LiveShelf;
  close: () => void;
  browse: () => void;
  leave: (id: string, run: () => void) => void;
  count: number;
}) {
  const [undo, setUndo] = useState<"shelf" | "reports" | "library" | null>(null);
  const nav = useStoryNavigation()!;
  const library = nav.library;
  const reports = useHazardReports();
  function line(label: string, action: () => void) {
    return (
      <button className="live-line" onClick={action}>
        {label}
      </button>
    );
  }
  return (
    <>
      <Downloads
        items={[
          ...shelf.items.map((i) => savedReading(i.path, i.entry)),
          ...library.saved.map(storyReading),
          ...reports.saved.map(hazardReading),
        ]}
      />
      <p>
        {count
          ? "Reopen the exact reading, recap or story you kept."
          : "Save a moment from Sources & time, or keep a day from its recap."}
      </p>
      {shelf.items.map(({ path, entry }, i) => {
        const stop = "snapshot" in entry ? snapshotMoment(entry.snapshot).stops[entry.index] : null;
        const art =
          "stories" in entry
            ? "day"
            : { quake: "fault", storm: "radar", solar: "sun", aurora: "aurora" }[entry.snapshot.kind];
        return (
          <Shot
            key={path}
            id={"live-kept-" + i}
            art={art}
            title={stop?.name ?? "Earth today"}
            detail={
              "stories" in entry
                ? "Recap · " + editionDate(entry.at)
                : labels[entry.snapshot.kind] +
                  " · " +
                  editionDate(entry.snapshot.at) +
                  " · " +
                  utc(entry.snapshot.at)
            }
            show={() => {
              close();
              live.restoreEntry(entry);
            }}
            remove={() => {
              setUndo("shelf");
              void shelf.remove(path);
            }}
          />
        );
      })}
      {library.saved.map((v, i) => {
        const id = "live-visit-" + i;
        const key = savedVisitKey(v);
        return (
          <Shot
            key={key}
            id={id}
            title={storyById(v.id)?.title ?? v.id}
            detail={visitNote(v)}
            art={v.id}
            show={() => leave(id, () => nav.resume(v, "live-more"))}
            remove={() => {
              setUndo("library");
              void library.remove(key);
            }}
          />
        );
      })}
      {reports.saved.map((r, i) => (
        <Shot
          key={r.key}
          id={"live-report-" + i}
          art={
            r.kind === "quake"
              ? "fault"
              : r.kind === "cyclone"
                ? "radar"
                : r.kind === "fire"
                  ? "fire"
                  : r.kind === "volcano"
                    ? "kilauea"
                    : "rain"
          }
          title={r.title}
          detail={r.source + " · " + r.value}
          show={() => {
            close();
            nav.findTarget({ kind: "report", report: r, saved: true });
          }}
          remove={() => {
            setUndo("reports");
            void reports.remove(r.key);
          }}
        />
      ))}
      <div role="status">
        {undo === "reports" ? reports.notice : undo === "library" ? library.notice : shelf.notice}
      </div>
      {undo === "reports" && reports.canUndo && line("Undo removal", () => void reports.undo())}
      {undo === "library" && library.canUndo && line("Undo removal", () => void library.undo())}
      {(undo === "shelf" || !undo) && shelf.undo && line("Undo removal", shelf.undo)}
      <button type="button" className="live-take" onClick={browse}>
        Browse stories →
      </button>
    </>
  );
}
