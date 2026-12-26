import { Discovery } from "./Discovery";
import type { View } from "./EarthView";
import { Saved } from "./Saved";
import { Shot, LiveCover } from "./LiveCard";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { StoryThumbnail } from "../StoryThumbnail";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { findObservatory } from "../visitor/observatorySearch";
import { visitAction } from "../visitor/visitAction";
import { visitNote } from "../visitor/visitNote";
import { useHazardReports } from "../visitor/HazardReports";

import { searchStories, storyById, normalizeStoryQuery, type SearchStory } from "../storyIndex";
import { storyPlace } from "../discovery/places";
import { openNamedReading } from "../discovery/namedReadings";
import { pushFilm } from "../film/filmLocation";
import { LocalSky } from "./LocalSky";
import { editionDate } from "./moment";

import type { LiveShelf } from "./useLiveShelf";
import type { LiveProps } from "./LiveLanding";

type Screen = "menu" | "stories" | "saved";
interface Props {
  live: LiveProps;
  go: (view: View) => void;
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
const first = ["float", "radar", "sky", "midnight", "pacific", "trails", "meteors", "fault"];
const catalogue = [
  ...first.map((id) => storyById(id)!),
  ...searchStories.filter((s) => !first.includes(s.id)),
];

export function LiveBrowse({ go, live, shelf, panel, open, close }: Props) {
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
  const [tab, pick] = useState(initial?.tab ?? 0);
  const picks = panel === "stories" && !query && topic === "All" && tab >= 0;
  const scroll = useRef(initial?.scroll ?? 0);
  const focus = useRef(initial?.focus ?? "");
  const input = useRef<HTMLInputElement>(null);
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
  function openSearch() {
    pick(-1);
    input.current?.focus();
  }
  function remember(id: string) {
    focus.current = id;
    scroll.current = title.current?.closest("dialog")?.scrollTop ?? 0;
  }
  function leave(id: string, run: () => void) {
    if (!chosen) remember(id);
    drawerReturn.current = { panel, tab, focus: focus.current, scroll: scroll.current, topic, query };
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
  const heading = panel === "stories" ? "Stories" : panel === "saved" ? "Saved" : "Menu";
  const cue =
    panel === "stories"
      ? "Earth, ocean & sky"
      : panel === "saved"
        ? "On this device · " + count + " saved"
        : "Meanwhile Live";
  const { places, layers, results } = useMemo(() => {
    if (panel !== "stories" || picks) return { places: [], layers: [], results: [] };
    const found = findObservatory(query);
    const hits = new Map(found.stories.map((story) => [story.id, story]));
    const terms = normalizeStoryQuery(query).split(/\s+/);
    const results = catalogue
      .filter((s) => {
        if (topic !== "All" && topicOf(s) !== topic && !(topic === "Earth" && s.topics?.includes("live")))
          return false;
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
        return hits.has(s.id) || terms.every((t) => text.includes(t));
      })
      .map((story) => hits.get(story.id) ?? story);
    const places = topic === "All" ? found.places : [];
    const layers = topic === "All" || topic === "Earth" ? found.layers : [];
    return { places, layers, results };
  }, [panel, query, topic, picks]);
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
            onClick={() =>
              leave(focus.current, () =>
                chosen.site
                  ? nav.resume(openNamedReading(chosen.site, nav.previewMap), "live-stories")
                  : nav.open(chosen.id, "live-stories"),
              )
            }
          >
            Open {chosen.title} →
          </button>
        )}
      </>
    );
  return (
    <>
      <small className="live-kicker">{picks ? editionDate(app.discoveries.now, true) + " · UTC" : cue}</small>
      <h2 id="live-title" tabIndex={-1} ref={title}>
        {picks ? "Discover" : heading}
      </h2>
      {panel === "stories" && (
        <>
          <div className="live-search">
            <button type="button" aria-label="Search all stories" onClick={openSearch}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <circle cx="10" cy="10" r="7" />
                <path d="m15 15 6 6" />
              </svg>
            </button>
            <input
              ref={input}
              type="search"
              value={query}
              onInput={(e) => {
                pick(-1);
                search(e.currentTarget.value);
              }}
              placeholder="Find a story, place or topic"
              aria-label="Find a story, place or topic"
            />
          </div>
          {picks && (
            <Discovery
              now={app.discoveries.now}
              history={library.recent.map((v) => v.id)}
              tab={tab}
              pick={(n) => (n === -1 ? openSearch() : pick(n))}
              preview={(id, story) => {
                remember(id);
                select(story);
              }}
            />
          )}
          {!picks && (
            <button
              className="live-kicker"
              onClick={() => {
                filter("All");
                search("");
                pick(0);
              }}
            >
              ← Discover
            </button>
          )}
          {!picks && (
            <div className="live-filter">
              {["All", "Earth", "Ocean", "Sky"].map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={topic === k}
                  onClick={() => {
                    pick(-1);
                    filter(k);
                  }}
                >
                  {k}
                </button>
              ))}
            </div>
          )}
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
              story.site?.label ??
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
          {!picks && !results.length && !places.length && !layers.length && (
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
          <Shot id="go-live" title="Live" detail="My Earth and Earth today" show={() => go("earth")} />
          <Shot
            id="go-explore"
            title="Explore"
            detail="Layers, time and depth"
            show={() => {
              close();
              nav.explore(document.getElementById("live-more")!);
            }}
          />
          <Shot
            id="go-stories"
            title="Stories"
            detail="Daily picks and the catalog"
            show={() => open("stories")}
          />
          <Shot
            id="go-cinema"
            title="Cinema"
            detail="Films and ambient scenes"
            show={() => {
              close();
              pushFilm("aurora", "live-more");
            }}
          />
          <h3>Across time</h3>
          {!live.snapshot.archive && line("Play 24 hours", () => go("replay"))}
          {line("Compare cities", () => go({ page: "pair" }))}
          {line("Tonight’s highlights", () => go({ page: "tonight" }))}
          {line("Earth this week", () => go({ page: "week" }))}
          {line("Time machine", () => go({ page: "archive" }))}
          {line("Tour controls", () => go({ page: "motion" }))}
          <h3>Your activity</h3>
          {line("Saved", () => open("saved"), count + " · Downloads")}
          {last && (
            <LiveCover
              trigger="live-continue"
              id={last.id}
              caption={"Continue · " + visitNote(last)}
              show={() => leave("live-continue", () => nav.resume(last, "live-more"))}
            />
          )}

          <LocalSky
            menu
            world={app.world}
            preference={app.views.skyCity}
            forecast={app.aurora.localForecast}
          />
          <h3>Observatory</h3>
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
        <Saved
          go={go}
          live={live}
          shelf={shelf}
          close={close}
          browse={() => open("stories")}
          leave={leave}
          count={count}
        />
      )}
    </>
  );
}
