import { StoryPreviewButton } from "./discovery/StoryPreview";
import { storyReaderIntent } from "./ObservatoryViews";
import { StoryThumbnail } from "./StoryThumbnail";
import { storyKind } from "./storyBrowse";
import type { SearchStory } from "./storyIndex";

export function StoryRow({
  story,
  buttonId,
  ready,
  unavailable,
  caption,
  open,
}: {
  story: SearchStory;
  buttonId: string;
  ready: boolean;
  unavailable: string | null | undefined;
  caption?: string;
  open: () => void;
}): JSX.Element {
  return (
    <div className="story-choice">
      <StoryThumbnail id={story.id} />
      <button
        id={buttonId}
        type="button"
        aria-describedby={`${buttonId}-note`}
        disabled={!ready || !!unavailable}
        {...storyReaderIntent(story.id)}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          open();
        }}
      >
        {story.title}
      </button>
      <small id={`${buttonId}-note`}>
        {caption && caption !== story.summary ? (
          <>
            <span className="story-promise">{unavailable ?? caption}</span>
            {!unavailable && <span className="sr-only">{story.summary}</span>}
          </>
        ) : (
          <>
            <span className="sr-only">{storyKind(story.id)}</span>
            <span className="story-promise">{unavailable ?? story.summary}</span>
          </>
        )}
      </small>
      <div className="story-row-preview">
        <StoryPreviewButton id={story.id} title={story.title} triggerId={buttonId} />
      </div>
      <svg className="story-choice-chevron" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
