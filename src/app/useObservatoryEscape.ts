import { useEffect } from "react";

export function useObservatoryEscape(onClose: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (event.target instanceof Element && event.target.closest("[data-open-compass]")) return;
      if (
        document.querySelector(
          ".film-dialog[open], .panorama[open], .cinema-sources[open], #saved-observations, #observatory-find, [data-feed-popover]:popover-open, [data-view-popover]:popover-open, [data-scene-story-picker]:popover-open",
        )
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      onClose();
    }
    window.addEventListener("keydown", escape, true);
    return () => window.removeEventListener("keydown", escape, true);
  }, [enabled, onClose]);
}
