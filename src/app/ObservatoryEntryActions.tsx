import { FilmEntry } from "./film/FilmEntry";
import { WorldReadingCues } from "./discovery/WorldReadingCues";
import { useStoryNavigation } from "./journeys/StoryNavigation";
import type { PacificEntry } from "./pacific/usePacificDescent";
import waterline from "./pacific/pacific-thumbnail.webp";
import "./landing-stories.css";
import "./pacific/pacific.css";
import "./pacific/pacific-section.css";

export function LandingStories({ pacific, ready }: { pacific: PacificEntry; ready: boolean }) {
  const navigation = useStoryNavigation();
  return (
    <div className="landing-stories">
      {!pacific.visible && <WorldReadingCues />}
      <div className="landing-story">
        <img className="story-thumbnail" src={waterline} alt="" width="800" height="534" />
        <span className="landing-story-text">
          <button
            type="button"
            id="open-pacific-descent"
            aria-describedby="landing-story-summary"
            aria-busy={pacific.loading || undefined}
            aria-disabled={pacific.loading || undefined}
            disabled={!ready}
            onClick={(event) => pacific.open(event.currentTarget)}
          >
            Through the Pacific
          </button>
          <small id="landing-story-summary" role="status">
            {pacific.status || "From orbit to the seafloor"}
          </small>
        </span>
        <span className="landing-story-arrow" aria-hidden="true">
          ↗
        </span>
      </div>
      <FilmEntry place="landing" film="aurora" label="Illustrated films" />
      <button type="button" id="browse-stories" onClick={() => navigation?.browse(true)}>
        All stories
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M3 10h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
    </div>
  );
}

export function ObservatoryEntryActions({ explore, browse }: { explore: () => void; browse: () => void }) {
  return (
    <div className="observatory-actions observatory-entry-actions">
      <button type="button" className="observatory-primary" onClick={explore}>
        Explore the globe
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <path d="m5 15 10-10M5 5h10v10" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <button type="button" id="browse-stories" onClick={browse}>
        Browse stories
      </button>
    </div>
  );
}
