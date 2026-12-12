import { createContext, useContext, useLayoutEffect, type ReactNode } from "react";
import { refreshAnnotations } from "../../globe/annotationInput";
import { useStoredFlag } from "../useStored";

const Markers = createContext<{ shown: boolean; toggle: () => void } | null>(null);

export function StoryMarkers({ children, exploring }: { children: ReactNode; exploring: boolean }) {
  const [enabled, save] = useStoredFlag("story-markers", true);
  useLayoutEffect(() => {
    if (exploring) refreshAnnotations();
  }, [enabled, exploring]);
  return (
    <Markers.Provider value={exploring ? { shown: enabled, toggle: () => save(!enabled) } : null}>
      {children}
    </Markers.Provider>
  );
}

export function useShowStoryMarkers() {
  return useContext(Markers)?.shown ?? true;
}

export function StoryMarkerToggle() {
  const markers = useContext(Markers);
  if (!markers) return null;
  return (
    <button
      type="button"
      aria-label="Story markers"
      aria-description="Show story shortcuts on the globe and map. Event markers stay visible."
      aria-pressed={markers.shown}
      onClick={markers.toggle}
    >
      Story markers <span aria-hidden="true">{markers.shown ? "On" : "Off"}</span>
    </button>
  );
}
