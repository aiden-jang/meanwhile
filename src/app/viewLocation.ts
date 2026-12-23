import { useSyncExternalStore } from "react";

const localPresentations = new Set<symbol>();

export function holdReadingLocation() {
  const key = Symbol();
  localPresentations.add(key);
  return () => localPresentations.delete(key);
}

export const readingLocationHeld = () => localPresentations.size > 0;

const VIEW_LOCATION_CHANGE = "meanwhile:view-location-change";

export function replaceViewLocation(url: string): void {
  history.replaceState(history.state, "", url);
  window.dispatchEvent(new Event(VIEW_LOCATION_CHANGE));
}

// A temporary view can borrow the address bar until a browser navigation takes it back.
export function temporaryViewLocation() {
  const previous = location.href;
  const release = holdReadingLocation();
  let current: string | null = previous;
  return {
    show(path: string) {
      if (current !== location.href || current === new URL(path, current).href) return;
      replaceViewLocation(path);
      current = location.href;
    },
    close() {
      release();
      if (current === location.href && current !== previous) replaceViewLocation(previous);
      current = null;
    },
  };
}

export function subscribeViewLocation(onChange: () => void): () => void {
  window.addEventListener(VIEW_LOCATION_CHANGE, onChange);
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener(VIEW_LOCATION_CHANGE, onChange);
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
}

const currentLocation = (): string => location.href;

export function useViewLocation(): string {
  return useSyncExternalStore(subscribeViewLocation, currentLocation);
}
