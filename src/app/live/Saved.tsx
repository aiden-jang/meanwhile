import { reportAnalytics } from "../../../analytics/browser";
import type { View } from "./EarthView";
import type { Kept } from "./paths/kept";
import "./collection.css";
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
function keptSummary(view: Kept) {
  if (view.page === "pair")
    return {
      title: view.pair.first + " & " + view.pair.second,
      art: "lights",
      detail: "Cities · " + editionDate(view.pair.at) + " · " + utc(view.pair.at),
    };
  if (view.page === "week")
    return {
      title: "Earth this week",
      art: "aurora",
      detail: editionDate(view.week.end - 86400000) + " · Stop " + (view.week.stop + 1) + " of 3",
    };
  return {
    title: view.history.split === null ? "Time machine" : "Then & now",
    art: "epic",
    detail: editionDate(view.history.at) + " · " + utc(view.history.at),
  };
}
export function Saved({
  go,
  live,
  shelf,
  close,
  browse,
  leave,
  count,
}: {
  go: (view: View) => void;
  live: LiveProps;
  shelf: LiveShelf;
  close: () => void;
  browse: () => void;
  leave: (id: string, run: () => void) => void;
  count: number;
}) {
  const [filter, select] = useState("All");
  const include = (category: string) => filter === "All" || category === filter;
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
          ...shelf.items.flatMap((i) => ("page" in i.entry ? [] : [savedReading(i.path, i.entry)])),
          ...library.saved.map(storyReading),
          ...reports.saved.map(hazardReading),
        ]}
      />
      <p>
        {count
          ? "Reopen a saved view or reading."
          : "Save a moment from Sources & time, or keep a day from its recap."}
      </p>
      <div className="live-filter" role="group" aria-label="Filter saved views">
        {["All", "Cities", "Recaps", "History", "Live", "Stories", "Reports"].map((c) => (
          <button key={c} aria-pressed={filter === c} onClick={() => select(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="savedGrid">
        {shelf.items.map(({ path, entry }, i) => {
          if ("page" in entry) {
            if (!include(entry.page === "pair" ? "Cities" : entry.page === "archive" ? "History" : "Recaps"))
              return null;
            return (
              <Shot
                key={path}
                id={"live-kept-" + i}
                {...keptSummary(entry)}
                show={() => {
                  reportAnalytics({ name: "view_reopened" });
                  go(entry);
                }}
                remove={() => {
                  setUndo("shelf");
                  void shelf.remove(path);
                }}
              />
            );
          }
          if (!include("stories" in entry ? "Recaps" : "Live")) return null;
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
                reportAnalytics({ name: "view_reopened" });
                live.restoreEntry(entry);
              }}
              remove={() => {
                setUndo("shelf");
                void shelf.remove(path);
              }}
            />
          );
        })}
        {include("Stories") &&
          library.saved.map((v, i) => {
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
        {include("Reports") &&
          reports.saved.map((r, i) => (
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
      </div>
      <p className="emptyShelf">No saved items here.</p>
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
