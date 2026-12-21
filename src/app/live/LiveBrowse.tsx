import { Shot, LiveCover } from "./LiveCard";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { StoryThumbnail } from "../StoryThumbnail";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { findObservatory } from "../visitor/observatorySearch";
import { visitAction } from "../visitor/visitAction";
import { visitNote } from "../visitor/VisitShelf";
import { useHazardReports } from "../visitor/HazardReports";
import { savedVisitKey } from "../visitor/library";
import { searchStories, storyById, normalizeStoryQuery, type SearchStory } from "../storyIndex";
import { storyPlace } from "../discovery/places";
import { pushFilm } from "../film/filmLocation";
import { LocalSky } from "./LocalSky";
import { editionDate, snapshotMoment, utc } from "./moment";
import { labels } from "./snapshot";
import type { LiveShelf } from "./useLiveShelf";
import type { LiveProps } from "./LiveLanding";

type Screen = "menu" | "stories" | "saved";
interface Props {
  live: LiveProps;
  shelf: LiveShelf;
  panel: Screen;
  open: (panel: Screen) => void;
  close: () => void;
}
const ocean = new Set([
  "float",
  "pacific",
  "swell",
  "tide",
  "iceberg",
  "drifter",
  "reef",
  "nino",
  "bloom",
  "tsunami",
  "seafloor",
]);
const topicOf = (story: SearchStory) =>
  ocean.has(story.id) ? "Ocean" : story.scene === "night" ? "Sky" : "Earth";
const first = ["float", "radar", "sky", "pacific", "meteors", "fault"];
const catalogue = [
  ...first.map((id) => storyById(id)!),
  ...searchStories.filter((s) => !first.includes(s.id)),
];

export function LiveBrowse({ live, shelf, panel, open, close }: Props) {
  const nav = useStoryNavigation()!;
  const reports = useHazardReports();
  const { app, drawerReturn } = live;
  const { library } = nav;
  const last = library.recent.find(
    (v) => !v.completed && visitAction(v) === "Continue" && !nav.unavailable(v.id),
  );
  const count = shelf.items.length + library.saved.length + reports.saved.length;
  const [initial] = useState(() => drawerReturn.current);
  const [query, search] = useState(initial?.query ?? "");
  const [topic, filter] = useState(initial?.topic ?? "All");
  const [chosen, select] = useState<SearchStory | null>(null);
  const [undo, setUndo] = useState<"shelf" | "reports" | "library" | null>(null);
  const scroll = useRef(initial?.scroll ?? 0);
  const focus = useRef(initial?.focus ?? "");
  const title = useRef<HTMLHeadingElement>(null);
  const detail = chosen && nav.unavailable(chosen.id);
  useLayoutEffect(() => {
    drawerReturn.current = null;
    const dialog = title.current?.closest("dialog");
    if (!dialog) return;
    const frame = requestAnimationFrame(() => {
      const el = !chosen && document.getElementById(focus.current);
      (el || title.current)?.focus({ preventScroll: true });
      dialog.scrollTop = chosen ? 0 : scroll.current;
    });
    return () => cancelAnimationFrame(frame);
  }, [chosen, panel, drawerReturn]);
  function remember(id: string) {
    focus.current = id;
    scroll.current = title.current?.closest("dialog")?.scrollTop ?? 0;
  }
  function leave(id: string, run: () => void) {
    if (!chosen) remember(id);
    drawerReturn.current = { panel, focus: focus.current, scroll: scroll.current, topic, query };
    close();
    run();
  }
  function line(label: string, action: () => void, badge = "") {
    return (
      <button type="button" className="live-line" onClick={action}>
        {label}
        <em aria-hidden="true">{badge} ↗</em>
      </button>
    );
  }
  const heading = panel === "stories" ? "Stories" : panel === "saved" ? "Saved" : "Explore";
  const cue =
    panel === "stories" ? "Earth, ocean & sky" : panel === "saved" ? "On this device" : "Meanwhile Live";
  const { places, layers, results } = useMemo(() => {
    if (panel !== "stories") return { places: [], layers: [], results: [] };
    const found = findObservatory(query);
    const terms = normalizeStoryQuery(query).split(/\s+/);
    const results = catalogue.filter((s) => {
      if (topic !== "All" && topicOf(s) !== topic) return false;
      const text = normalizeStoryQuery(
        [
          s.title,
          s.summary,
          s.keywords,
          s.location,
          storyPlace(s.id)?.label,
          topicOf(s),
          s.id === "float" ? "underwater North Atlantic" : "",
        ].join(" "),
      );
      return found.stories.some((v) => v.id === s.id) || terms.every((t) => text.includes(t));
    });
    const places = topic === "All" ? found.places : [];
    const layers = topic === "All" || topic === "Earth" ? found.layers : [];
    return { places, layers, results };
  }, [panel, query, topic]);
  if (chosen)
    return (
      <>
        <button type="button" className="live-kicker" onClick={() => select(null)}>
          ← Back to {heading}
        </button>
        <h2 id="live-title" tabIndex={-1} ref={title}>
          {chosen.title}.
        </h2>
        <div className="live-still">
          <StoryThumbnail id={chosen.id} featured />
        </div>
        <p>{chosen.summary}</p>
        {detail ? (
          <p role="status">{detail}</p>
        ) : (
          <button
            type="button"
            className="live-take"
            disabled={chosen.id === "pacific" && app.pacific.loading}
            onClick={() => leave(focus.current, () => nav.open(chosen.id, "live-stories"))}
          >
            Open {chosen.title} →
          </button>
        )}
      </>
    );
  return (
    <>
      <small className="live-kicker">{cue}</small>
      <h2 id="live-title" tabIndex={-1} ref={title}>
        {heading}.
      </h2>
      {panel === "stories" && (
        <>
          <label className="live-search">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <circle cx="10" cy="10" r="7" />
              <path d="m15 15 6 6" />
            </svg>
            <input
              type="search"
              value={query}
              onInput={(e) => search(e.currentTarget.value)}
              placeholder="Find a story, place or topic"
              aria-label="Find a story, place or topic"
            />
          </label>
          <div className="live-filter">
            {["All", "Earth", "Ocean", "Sky"].map((k) => (
              <button key={k} type="button" aria-pressed={topic === k} onClick={() => filter(k)}>
                {k}
              </button>
            ))}
          </div>
          {[...places, ...layers].map((target) => (
            <div key={target.kind + target.name}>
              {line(
                target.name,
                () => {
                  close();
                  nav.findTarget(target);
                },
                target.kind === "place" ? "Place" : "Layer",
              )}
            </div>
          ))}
          {results.map((story) => {
            const id = "live-result-" + story.id;
            const place =
              story.location ??
              storyPlace(story.id)?.label ??
              (story.id === "sky" ? app.views.skyCity.name : story.id === "float" ? "North Atlantic" : "");
            return (
              <Shot
                key={id}
                id={id}
                art={story.id}
                title={story.title}
                detail={[topicOf(story), place].filter(Boolean).join(" · ")}
                show={() => {
                  remember(id);
                  select(story);
                }}
              />
            );
          })}
          {!results.length && !places.length && !layers.length && (
            <>
              <p role="status">No matching stories. Try a different topic.</p>
              <button
                type="button"
                className="live-take"
                onClick={() => {
                  filter("All");
                  search("");
                }}
              >
                Reset search
              </button>
            </>
          )}
          {line("All stories", () => {
            close();
            nav.browse(true);
          })}
          {line("Illustrated films", () => {
            close();
            pushFilm("aurora", "live-stories");
          })}
        </>
      )}
      {panel === "menu" && (
        <>
          {last && (
            <LiveCover
              trigger="live-continue"
              id={last.id}
              caption={"Continue · " + visitNote(last)}
              show={() => leave("live-continue", () => nav.resume(last, "live-more"))}
            />
          )}
          {line("Find a place or story", () => open("stories"))}
          {line("Saved", () => open("saved"), String(count))}
          <LocalSky
            menu
            world={app.world}
            preference={app.views.skyCity}
            forecast={app.aurora.localForecast}
          />
          {line("Earth · Live layers", () => {
            close();
            nav.openEntrance("live");
          })}
          {line("Below the Surface", () => {
            close();
            nav.openEntrance("depth");
          })}
          {line("After Dark", () => {
            close();
            nav.openEntrance("night");
          })}
          {line("Open full observatory", () => {
            close();
            live.full();
          })}
          <div className="live-legal">
            <a href="https://accounts.aidenjang.com/privacy#legal-cookies-and-analytics">Privacy</a>{" "}
            <a href="https://accounts.aidenjang.com/terms">Terms</a>
          </div>
        </>
      )}
      {panel === "saved" && (
        <>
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
          <button type="button" className="live-take" onClick={() => open("stories")}>
            Browse stories →
          </button>
        </>
      )}
    </>
  );
}
