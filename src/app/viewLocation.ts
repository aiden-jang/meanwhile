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
