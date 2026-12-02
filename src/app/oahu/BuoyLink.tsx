import { useStoryNavigation } from "../journeys/StoryNavigation";
import "./oahu.css";
export function BuoyLink({ at, map, archive = false }: { at: number; map: boolean; archive?: boolean }) {
  const nav = useStoryNavigation();
  if (!nav) return null;
  const id = archive ? "tide" : "swell";
  const trigger = archive ? "related-story-oahu-archive" : "related-story-oahu-buoy";
  return (
    <button
      id={trigger}
      className="oahu-buoy-link"
      type="button"
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        const sameDay = new Date(at).toISOString().startsWith("2025-10-09");
        nav.resume(
          {
            id,
            seen: Date.now(),
            position: {
              moment: {
                id,
                choice: archive ? "1612340" : "098",
                chapter: "oahu",
                map,
                at: sameDay ? at : Date.UTC(2025, 9, 9, 12),
              },
            },
          },
          trigger,
          false,
          { map },
        );
      }}
    >
      <span>
        <strong>{archive ? "Open Oʻahu’s coastal record" : "Read the Mokapu buoy"}</strong>
        <small>
          {archive ? "9 Oct 2025 archive · Honolulu and Mokapu" : "Off Oʻahu · 9 Oct 2025 wave record"}
        </small>
      </span>
      <span aria-hidden="true">→</span>
    </button>
  );
}
