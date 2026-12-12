import { useRef, useState, type ReactNode, type RefObject } from "react";
import { useMedia } from "./useNarrow";
import { StoryRow } from "./StoryRow";
import type { useObservatory } from "./useObservatory";
import { openNamedReading } from "./discovery/namedReadings";
import { findStories } from "./storyIndex";
import { useStoryNavigation } from "./journeys/StoryNavigation";

type Observatory = ReturnType<typeof useObservatory>;

export function resetStoryResults(target: Element) {
  target.closest("#chrome-rail")?.scrollTo({ top: 0 });
}

export function StorySearch({
  deck,
  ready,
  scene,
  filter,
  onSearchAll,
  onSearch,
  showJourneys,
  results,
  journeyControl,
  children,
}: {
  filter?: ReactNode;
  scene: import("./useObservatory").EarthScene | null;
  onSearchAll: () => void;
  onSearch: () => void;
  showJourneys: boolean;
  deck: Observatory["observations"];
  ready: boolean;
  results: RefObject<HTMLDivElement>;
  journeyControl?: ReactNode;
  children: ReactNode;
}): JSX.Element {
  const navigation = useStoryNavigation();
  const input = useRef<HTMLInputElement>(null);
  const shortPhone = useMedia("(max-width: 599px) and (max-height: 740px)");
  const [topicsOpen, setTopicsOpen] = useState(false);
  const topicButton = useRef<HTMLButtonElement>(null);
  const matches = findStories(deck.query, scene);
  const otherMatches = scene && matches.length === 0 ? findStories(deck.query).length : 0;
  const scope = scene
    ? { live: "Earth", depth: "Below the Surface", night: "After Dark" }[scene]
    : "all stories";
  const clear = () => {
    if (input.current) resetStoryResults(input.current);
    onSearch();
    deck.setQuery("");
    input.current?.focus({ preventScroll: true });
  };
  return (
    <>
      <div className="story-tools">
        <div className="story-search-line">
          <div className="story-search explorer-search">
            <label className="sr-only" htmlFor="story-search-input">
              Find a story
            </label>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="m15 15 6 6" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <input
              ref={input}
              id="story-search-input"
              type="search"
              name="story"
              autoComplete="off"
              value={deck.query}
              placeholder={shortPhone ? "Find…" : "Find a story…"}
              onInput={(e) => {
                resetStoryResults(e.currentTarget);
                onSearch();
                deck.setQuery(e.currentTarget.value);
              }}
            />
            {deck.query && (
              <button type="button" className="story-search-reset" aria-label="Clear search" onClick={clear}>
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                  <path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>
            )}
          </div>
          {journeyControl}
          {filter && !showJourneys && (
            <button
              type="button"
              className="story-topic-jump"
              ref={topicButton}
              aria-expanded={shortPhone ? topicsOpen : undefined}
              aria-controls="story-topic-options"
              onClick={(event) => {
                const tools = event.currentTarget.closest(".story-tools");
                resetStoryResults(event.currentTarget);
                if (shortPhone) setTopicsOpen(!topicsOpen);
                if (!shortPhone || !topicsOpen)
                  requestAnimationFrame(() =>
                    tools
                      ?.querySelector<HTMLButtonElement>('.story-category [aria-pressed="true"]')
                      ?.focus({ preventScroll: true }),
                  );
              }}
            >
              {shortPhone && scene ? scope : "Topics"}
              {shortPhone && <span aria-hidden="true"> ⌄</span>}
            </button>
          )}
        </div>
        <div
          id="story-topic-options"
          hidden={showJourneys || (shortPhone && !topicsOpen)}
          onClick={(event) => {
            if (shortPhone && (event.target as Element).closest("button")) {
              setTopicsOpen(false);
              topicButton.current?.focus({ preventScroll: true });
            }
          }}
          onKeyDown={(event) => {
            if (shortPhone && event.key === "Escape") {
              event.stopPropagation();
              setTopicsOpen(false);
              topicButton.current?.focus({ preventScroll: true });
            }
          }}
        >
          {filter}
        </div>
      </div>
      <div className="story-results" ref={results}>
        {!showJourneys && deck.query.trim() && (
          <section className="stories-group" aria-label="Search results">
            <p role="status" className="observation-note">
              {matches.length
                ? `${matches.length} ${matches.length === 1 ? "match" : "matches"} in ${scope}`
                : otherMatches
                  ? `No matches in ${scope}. ${otherMatches} ${otherMatches === 1 ? "match" : "matches"} in other topics.`
                  : `No matches in ${scope}. Try a place, year or subject.`}
            </p>
            {scene && (
              <button
                type="button"
                className="story-search-clear"
                onClick={() => {
                  if (input.current) resetStoryResults(input.current);
                  onSearchAll();
                  input.current?.focus({ preventScroll: true });
                }}
              >
                Search all stories
              </button>
            )}
            {!matches.length && !scene && (
              <button type="button" className="story-search-clear" onClick={clear}>
                Reset search
              </button>
            )}
            <div>
              {matches.map((story) => {
                const id = `search-story-${story.id}`;
                return (
                  <StoryRow
                    key={story.id}
                    story={story}
                    buttonId={id}
                    ready={ready}
                    unavailable={navigation?.unavailable(story.id)}
                    {...(story.site && { caption: story.site.label })}
                    open={() =>
                      story.site && navigation
                        ? navigation.resume(openNamedReading(story.site, navigation.previewMap), id)
                        : navigation?.open(story.id, id)
                    }
                  />
                );
              })}
            </div>
          </section>
        )}
        {children}
      </div>
    </>
  );
}
