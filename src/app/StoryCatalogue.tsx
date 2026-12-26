import { FilmEntry } from "./film/FilmEntry";
import { firstFloatProfile } from "./float/firstProfile";
import { useStoryNavigation } from "./journeys/StoryNavigation";
import { StoryRow } from "./StoryRow";
import { StoryThumbnail } from "./StoryThumbnail";
import { browseStories, storyButtonId } from "./storyBrowse";
import { journeys } from "./journeys/catalogue";
import { moonPathOpening } from "./tonight/moonPathOpening";
import { ContinueVisit } from "./visitor/ContinueVisit";
import type { Visit, VisitPosition } from "./visitor/library";
import "./story-catalogue.css";

const picks = [
  { id: "float", title: "Float Dive", promise: "Trace temperature and salinity as the float rises." },
  { id: "moonfall", title: "Moonfall", promise: "Taurus–Littrow · Drive the Apollo 17 route." },
  { id: "kilauea", title: "Kīlauea", promise: "Kapoho Bay · Compare the coast before and after the lava." },
] as const;
const catalogueLeads: Record<string, [number, string]> = {
  pacific: [1, "Dive from orbit to a recorded ocean profile."],
  tonga: [1, "Drag the wave through a measured pressure trace."],
  midnight: [2, "Three nights on the Arctic horizon"],
  trails: [3, "Four hours of stars over two hemispheres"],
  rupture: [2, "Recorded shaking · Tōhoku"],
  katrina: [3, "Hurricane Katrina · Gulf of Mexico"],
  megaflash: [4, "Satellite lightning detections"],
  sky: [5, "Moon and planets above your city"],
};
const otherStories = browseStories(null, true)
  .filter(({ id }) => !picks.some((pick) => pick.id === id))
  .sort((left, right) => (catalogueLeads[left.id]?.[0] ?? 6) - (catalogueLeads[right.id]?.[0] ?? 6));

function opening(id: (typeof picks)[number]["id"], map: boolean): VisitPosition {
  switch (id) {
    case "float":
      return { float: { profile: `recorded/${firstFloatProfile.id}`, index: 0, map } };
    case "kilauea":
      return { moment: { id, map, chapter: "compare" } };
    case "moonfall":
      return {};
  }
}

export function StoryCatalogue({ ready, recent }: { ready: boolean; recent: Visit | undefined }) {
  const navigation = useStoryNavigation();
  const progress = navigation?.journeyProgress;
  const moonUnavailable = navigation?.unavailable("sky");
  const unfinished = journeys.find(({ id }) => id === progress?.id);
  return (
    <>
      {recent && <ContinueVisit visit={recent} />}
      {progress && unfinished && navigation && (
        <button
          type="button"
          id={`journey-continue-${unfinished.id}`}
          className="catalogue-journey-return"
          disabled={!!navigation.unavailable(unfinished.steps[progress.step]!.id)}
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            navigation.continueJourney(unfinished.id, event.currentTarget.id);
          }}
        >
          <span>Continue {unfinished.title}</span>
          <small>
            {progress.step + 1} of {unfinished.steps.length}
          </small>
        </button>
      )}
      <section className="catalogue-picks" aria-labelledby="catalogue-picks-title">
        <header className="catalogue-picks-heading">
          <h3 id="catalogue-picks-title" tabIndex={-1}>
            Start here
          </h3>
          <button
            type="button"
            onClick={() => {
              const heading = document.getElementById("catalogue-more-title");
              heading?.scrollIntoView({ block: "start" });
              heading?.focus({ preventScroll: true });
            }}
          >
            More stories
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
              <path d="M10 3v13m-5-5 5 5 5-5" stroke="currentColor" fill="none" strokeWidth="1.5" />
            </svg>
          </button>
        </header>
        {picks.map(({ id, title, promise }) => {
          const buttonId = storyButtonId(id);
          const unavailable = navigation?.unavailable(id);
          return (
            <div className="catalogue-pick" data-pick={id} key={id}>
              <StoryThumbnail id={id} featured={id === "float"} />
              <span>
                {id === "float" && <span className="catalogue-origin">North Atlantic</span>}
                <button
                  type="button"
                  id={buttonId}
                  aria-describedby={`${buttonId}-note`}
                  disabled={!ready || !!unavailable}
                  onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true });
                    navigation?.resume(
                      { id, seen: Date.now(), position: opening(id, navigation.previewMap) },
                      buttonId,
                    );
                  }}
                >
                  {title}
                </button>
                <small id={`${buttonId}-note`}>{unavailable ?? promise}</small>
              </span>
              <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                <path d="M3 10h13m-5-5 5 5-5 5" stroke="currentColor" fill="none" strokeWidth="1.5" />
              </svg>
            </div>
          );
        })}
        <div className="catalogue-moon-path">
          <button
            aria-describedby="moon-path-city"
            id="open-moon-path"
            type="button"
            disabled={!ready || !!moonUnavailable}
            onClick={(event) => {
              if (!navigation) return;
              event.currentTarget.focus({ preventScroll: true });
              const now = Date.now();
              navigation.resume(
                {
                  id: "sky",
                  seen: now,
                  position: { sky: moonPathOpening(navigation.previewCity, now) },
                },
                event.currentTarget.id,
              );
            }}
          >
            <svg
              aria-hidden="true"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            >
              <path d="M20.7 14.6a9 9 0 0 1-11.3-11.3 9 9 0 1 0 11.3 11.3Z" />
              <path d="M16.5 3v6m-3-3h6" />
            </svg>
            Drag the Moon
          </button>
          <small id="moon-path-city">{moonUnavailable ?? navigation?.previewCity.name}</small>
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M3 10h13m-5-5 5 5-5 5" />
          </svg>
        </div>
      </section>
      <FilmEntry place="browse" film="discover" label="Watch in Cinema" />
      <section className="stories-group catalogue-more" aria-labelledby="catalogue-more-title">
        <h3 id="catalogue-more-title" tabIndex={-1}>
          More stories
        </h3>
        {otherStories.map((story) => {
          const id = storyButtonId(story.id);
          return (
            <StoryRow
              key={story.id}
              story={story}
              buttonId={id}
              ready={ready}
              unavailable={navigation?.unavailable(story.id)}
              caption={catalogueLeads[story.id]?.[1] ?? story.summary}
              open={() => navigation?.open(story.id, id)}
            />
          );
        })}
      </section>
    </>
  );
}
