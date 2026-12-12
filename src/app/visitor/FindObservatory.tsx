import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { StoryThumbnail } from "../StoryThumbnail";
import { storyReaderIntent } from "../ObservatoryViews";
import { searchStories, normalizeStoryQuery } from "../storyIndex";
import { savedVisitKey, type Library, type Visit } from "./library";
import { visitNote } from "./VisitShelf";
import { LayerIcon } from "../LayerIcon";
import { findObservatory, type ExploreTarget } from "./observatorySearch";
import type { EarthScene } from "../useObservatory";
import { openFind, type FindPosition } from "./findPosition";
import { loadKilauea } from "../kilauea/loadKilauea";
import { savedStationPoint } from "./savedStationPoint";
import { FindPlacePin } from "./FindPlacePin";
import { openNamedReading } from "../discovery/namedReadings";
import { storyPlace } from "../discovery/places";
import { ORIGIN } from "../tonga/tongaTimeline";
import type { ObservatoryProps } from "../observatoryProps";
import { prepareLavaRelief } from "../kilauea/lavaRelief";
import { FindPlaceResults } from "./FindPlaceResults";
import { FindReportResults, useFindReports } from "./FindReportResults";
import { FindReefResult, reefReading, reefPlace } from "./FindReefResult";
import { FindLuxorResult, luxorReading } from "./FindLuxorResult";
import { luxor } from "../shadow/luxor";

export function FindObservatory({
  map,
  onClose,
  open,
  explore,
  unavailable,
  library,
  openJourney,
  openEntrance,
  resume,
  position,
  launch,
  world,
}: {
  world: ObservatoryProps["world"];
  map: boolean;
  onClose: () => void;
  open: (id: string) => void;
  explore: (target: ExploreTarget) => void;
  unavailable: (id: string) => string | null;
  library: Library;
  openJourney: (id: string) => void;
  openEntrance: (id: EarthScene) => void;
  resume: (visit: Visit, recent: boolean) => void;
  position: FindPosition | null;
  launch: (position: FindPosition, next: () => void) => void;
}) {
  const [query, setQuery] = useState(position?.query ?? "");
  const arrival = useRef(position);
  const [heldList, setHeldList] = useState(position);
  const [hovered, setHovered] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const edit = (value: string) => {
    setQuery(value);
    setHeldList(null);
    setHovered(undefined);
    setFocused(undefined);
  };
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => openFind(dialog.current!, search.current!, arrival.current), []);
  const recent = heldList?.recent ?? library.recent;
  const saved = heldList?.saved ?? library.saved;
  const results = findObservatory(query, { ...library, recent, saved });
  const reports = useFindReports(query, heldList?.reports);
  const { entrances, places, stories, layers, journeys } = results;
  const term = normalizeStoryQuery(query);
  const showLuxor = results.luxorEclipse;
  const ranked = [
    ...(results.reefRecord ? [{ key: reefReading, names: ["Florida Keys", "Reef heat 2023"] }] : []),
    ...(showLuxor
      ? [{ key: luxorReading, names: ["Luxor", "Egypt", "Luxor eclipse", "Egypt eclipse"] }]
      : []),
    ...entrances.map(({ id, terms }) => ({ key: `entrance:${id}`, names: terms })),
    ...layers.map(({ id, name }) => ({ key: `layer:${id}`, names: [id, name] })),
    ...places.map(({ name }) => ({ key: `place:${name}`, names: [name] })),
    ...stories
      .filter(({ id }) => !unavailable(id))
      .map(({ id, title }) => ({ key: `story:${id}`, names: [title] })),
    ...journeys.map(({ id, title }) => ({ key: `journey:${id}`, names: [title] })),
    ...reports.map(({ key, report }) => ({ key, names: [report.title] })),
  ];
  const primary =
    ranked.find(({ names }) => names.some((name) => normalizeStoryQuery(name) === term))?.key ??
    ranked[0]?.key ??
    (["Saved readings", "Recent visits"] as const).flatMap((label) =>
      (label === "Saved readings" ? results.saved : results.recent)
        .filter(({ id }) => !unavailable(id))
        .map((visit) => `${label}:${savedVisitKey(visit)}`),
    )[0];
  const offersKilauea = stories.some(({ id }) => id === "kilauea");
  useEffect(() => {
    if (!offersKilauea) return;
    void loadKilauea().catch(() => {});
    void prepareLavaRelief();
    document.querySelector("#globe-view canvas")?.dispatchEvent(new Event("prepare-observation-raster"));
  }, [offersKilauea]);
  const typing = !!query.trim();
  const selected = hovered ?? focused ?? (typing ? primary : undefined);
  const tonga = selected === "story:tonga";
  const foundPlace = places.find(({ name }) => selected === `place:${name}`);
  const report = reports.find(({ key }) => selected === key)?.report;
  const savedResult =
    results.saved.find((visit) => selected === `Saved readings:${savedVisitKey(visit)}`) ??
    results.recent.find((visit) => selected === `Recent visits:${savedVisitKey(visit)}`);
  const storyResult = stories.find(({ id }) => selected === `story:${id}`);
  const location =
    selected === reefReading
      ? reefPlace
      : selected === luxorReading
        ? { ...luxor, label: "Luxor · Egypt" }
        : savedResult
          ? savedStationPoint(savedResult)
          : foundPlace
            ? { ...foundPlace, label: foundPlace.name }
            : tonga
              ? { ...ORIGIN, label: "Hunga Tonga" }
              : storyResult
                ? (storyResult.site ?? storyPlace(storyResult.id))
                : report && { ...report, label: report.title };
  const groups = [entrances, places, stories, layers, journeys, results.saved, results.recent, reports];
  const featured = Number(results.reefRecord) + Number(showLuxor);
  const count = groups.reduce((sum, group) => sum + group.length, featured);
  const choose = (result: string, next: () => void) => {
    const panel = dialog.current!;
    const scroll = panel.scrollTop;
    panel.close();
    launch({ query, result, scroll, recent, saved, reports }, next);
  };
  return createPortal(
    <dialog
      ref={dialog}
      id="observatory-find"
      className="saved-collection"
      aria-labelledby="observatory-find-title"
      onPointerOver={(event) => {
        if (event.pointerType === "mouse")
          setHovered(
            (event.target as Element).closest<HTMLElement>("[data-find-result]")?.dataset.findResult,
          );
      }}
      onPointerLeave={() => setHovered(undefined)}
      onFocusCapture={(event) =>
        setFocused(event.target.closest<HTMLElement>("[data-find-result]")?.dataset.findResult)
      }
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {location && world && (
        <FindPlacePin key={location.label} world={world} place={location} eruption={tonga} />
      )}
      <div className="find-toolbar">
        <div className="saved-collection-heading">
          <h2 id="observatory-find-title">Find</h2>
          <button type="button" aria-label="Close Find" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="story-search explorer-search">
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="6.5" />
            <path d="m15 15 6 6" />
          </svg>
          <input
            ref={search}
            type="search"
            autoComplete="off"
            aria-label="Search places, stories and layers"
            aria-description="Search reports by place or event name."
            placeholder="Try Tokyo, Tonga or radar…"
            value={query}
            onInput={(event) => {
              edit(event.currentTarget.value);
              dialog.current?.scrollTo(0, 0);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              const options = Array.from(
                dialog.current?.querySelectorAll<HTMLButtonElement>(".find-result:enabled") ?? [],
              );
              options.find((row) => row.dataset["findResult"] === primary)?.click();
            }}
          />
        </div>
        {typing && primary && <p className="find-enter-hint">Enter opens the highlighted result</p>}
      </div>
      <p className="sr-only" role="status">
        {query.trim() ? `${count} ${count === 1 ? "result" : "results"}` : ""}
      </p>
      {(!typing || !count) && (
        <>
          <p className="find-empty">
            {typing ? "No matches. " : ""}
            Search reports by place or event name, or find cities, layers, stories, journeys and saved
            readings.
          </p>
          <div className="find-examples" aria-label="Search examples">
            {["Tokyo", "Storm radar", "Ice in Motion"].map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => {
                  edit(example);
                  search.current?.focus();
                }}
              >
                {example}
              </button>
            ))}
          </div>
        </>
      )}
      {results.reefRecord && (
        <FindReefResult {...{ map, choose, resume }} primary={primary === reefReading} />
      )}
      {showLuxor && (
        <FindLuxorResult key={query} {...{ map, choose, resume }} primary={primary === luxorReading} />
      )}
      {!!entrances.length && (
        <section className="find-results" aria-label="Explore shortcuts">
          <h3>Explore</h3>
          {entrances.map(({ id, name, detail }) => (
            <button
              key={id}
              type="button"
              className="find-result"
              data-find-result={`entrance:${id}`}
              data-find-primary={primary === `entrance:${id}` || undefined}
              onClick={() => choose(`entrance:${id}`, () => openEntrance(id))}
            >
              <span>
                <strong>{name}</strong>
                <small>{detail}</small>
              </span>
              <span aria-hidden="true">→</span>
            </button>
          ))}
        </section>
      )}
      {(
        [
          ["Saved readings", results.saved],
          ["Recent visits", results.recent],
        ] as const
      ).map(
        ([label, visits]) =>
          visits.length > 0 && (
            <section key={label} className="find-results" aria-label={label}>
              <h3>{label}</h3>
              {visits.map((visit) => (
                <button
                  key={savedVisitKey(visit)}
                  type="button"
                  className="find-result find-story-result"
                  data-find-result={`${label}:${savedVisitKey(visit)}`}
                  data-find-primary={(typing && primary === `${label}:${savedVisitKey(visit)}`) || undefined}
                  disabled={!!unavailable(visit.id)}
                  onClick={() =>
                    choose(`${label}:${savedVisitKey(visit)}`, () => resume(visit, label === "Recent visits"))
                  }
                >
                  <StoryThumbnail id={visit.id} />
                  <span>
                    {searchStories.find(({ id }) => id === visit.id)?.title ?? visit.id}
                    <small>{unavailable(visit.id) ?? visitNote(visit)}</small>
                  </span>
                </button>
              ))}
            </section>
          ),
      )}
      {!!layers.length && (
        <section className="find-results" aria-label="Layers">
          <h3>Layers</h3>
          {layers.map((layer) => (
            <button
              type="button"
              className="find-result"
              key={layer.id}
              data-find-primary={primary === `layer:${layer.id}` || undefined}
              data-find-result={`layer:${layer.id}`}
              onClick={() => choose(`layer:${layer.id}`, () => explore(layer))}
            >
              <LayerIcon layer={layer.id} />
              <span>{layer.name}</span>
              <span aria-hidden="true">→</span>
            </button>
          ))}
        </section>
      )}
      {!!journeys.length && (
        <section className="find-results" aria-label="Journeys">
          <h3>Journeys</h3>
          {journeys.map((journey) => (
            <button
              key={journey.id}
              data-find-primary={primary === `journey:${journey.id}` || undefined}
              data-find-result={`journey:${journey.id}`}
              type="button"
              className="find-result find-story-result"
              onClick={() => choose(`journey:${journey.id}`, () => openJourney(journey.id))}
            >
              <StoryThumbnail id={journey.steps[0]!.id} />
              <span>
                {journey.title}
                <small>{journey.summary}</small>
              </span>
            </button>
          ))}
        </section>
      )}
      <FindPlaceResults {...{ places, primary, choose, explore }} />
      <FindReportResults {...{ reports, primary, choose, explore }} />
      {!!stories.length && (
        <section className="find-results" aria-label="Stories">
          <h3>Stories</h3>
          {stories.map((story) => {
            const reason = unavailable(story.id);
            const region = storyPlace(story.id)?.label;
            const detail =
              (story.site?.story === "rain" ? "San Francisco · Replay 5 Jan 2023" : story.site?.label) ??
              (region && term && normalizeStoryQuery(region).includes(term)
                ? region
                : story.id === "pacific"
                  ? "Descend the December 2024 cast"
                  : (story.location ?? story.summary));
            return (
              <button
                key={story.id}
                data-find-primary={primary === `story:${story.id}` || undefined}
                data-find-recovered={
                  (arrival.current?.result === `story:${story.id}` && query === arrival.current?.query) ||
                  undefined
                }
                aria-label={story.title}
                aria-description={reason ?? detail}
                data-find-result={`story:${story.id}`}
                type="button"
                className="find-result find-story-result"
                disabled={!!reason}
                {...storyReaderIntent(story.id)}
                onClick={() =>
                  choose(`story:${story.id}`, () =>
                    story.site ? resume(openNamedReading(story.site, map), false) : open(story.id),
                  )
                }
              >
                <StoryThumbnail id={story.id} />
                <span>
                  {story.title}
                  <small className={tonga && story.id === "tonga" ? "find-tonga-location" : undefined}>
                    {reason ?? detail}
                  </small>
                  {tonga && story.id === "tonga" && (
                    <small className="find-unseen">South Pacific · outside this view</small>
                  )}
                </span>
                <span aria-hidden="true">→</span>
              </button>
            );
          })}
        </section>
      )}
    </dialog>,
    document.querySelector(".frame") ?? document.body,
  );
}
