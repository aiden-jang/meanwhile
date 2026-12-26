import { useLayoutEffect, useRef } from "react";
import { earthStories, type HorizonStoryId } from "../earth-stories/catalogue";
import { ShareMoment } from "../observations/StorySession";
import { SaveVisit } from "../visitor/VisitShelf";
import { useStoryNavigation } from "../journeys/StoryNavigation";

export function useModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.focus();
    return () => dialog.close();
  }, []);
  return ref;
}

interface Props {
  id: HorizonStoryId;
  place: string;
  instant: string;
  reading: string;
  onDismiss: () => void;
}
export function FieldNotes({ id, place, instant, reading, onDismiss }: Props) {
  const modal = useModal();
  const story = earthStories[id];
  const next = id === "midnight" ? "trails" : "midnight";
  const navigation = useStoryNavigation();
  return (
    <dialog
      ref={modal}
      className="panorama-notes"
      aria-labelledby="panorama-notes-title"
      onCancel={(e) => {
        e.stopPropagation();
        e.preventDefault();
        onDismiss();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
    >
      <article>
        <button type="button" onClick={onDismiss} aria-label="Close field notes">
          ×
        </button>
        <h2 id="panorama-notes-title">Field notes</h2>
        <p>
          {place}
          <br />
          {instant} local · {reading}
        </p>
        <div className="panorama-actions">
          <SaveVisit showIcon />
          <ShareMoment showIcon />
        </div>
        <p>
          {id === "midnight"
            ? "Look north across an illustrated fjord. Each date marks solar midnight, when the Sun is lowest. Switch dates to compare the same point in the night. The Sun is enlarged for visibility."
            : "The exposure begins at 22:00 local time. As Earth turns, the stars draw arcs around the celestial pole. Switch to a single frame to see where the stars are now."}
        </p>
        <p>{story.note}</p>
        <p>Drag across the sky to move through time. Use the arrow keys for ten-minute steps.</p>
        <a href={story.url} target="_blank" rel="noreferrer">
          {story.source} ↗
        </a>
        {navigation && (
          <button type="button" className="panorama-next" onClick={() => navigation.open(next)}>
            Explore {earthStories[next].title} →
          </button>
        )}
      </article>
    </dialog>
  );
}
