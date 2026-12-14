import { useStoryNavigation } from "../journeys/StoryNavigation";
import { pushFilm } from "./filmLocation";
import { filmForStory, type CinemaId } from "./filmIds";
import "./film-entry.css";
export function FilmEntry({ place, film, label }: { place: string; film?: CinemaId; label?: string }) {
  const active = useStoryNavigation()?.active;
  const id = film ?? filmForStory(active);
  return (
    <button
      type="button"
      className="film-entry"
      id={"watch-" + place}
      aria-haspopup="dialog"
      onClick={(event) => {
        const button = event.currentTarget;
        const menu = button.closest<HTMLElement>("[data-view-popover]");
        menu?.hidePopover();
        const origin = menu ? "observatory-options" : button.id;
        document.getElementById(origin)?.focus({ preventScroll: true });
        pushFilm(id, origin);
      }}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.3" />
        <path d="M9.8 7.3 17 12l-7.2 4.7z" fill="currentColor" />
      </svg>
      <span>{label ?? (id === "discover" ? "Cinema" : "Watch illustrated scene")}</span>
    </button>
  );
}
