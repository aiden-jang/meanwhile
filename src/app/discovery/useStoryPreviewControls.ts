import { useRef, useState, type MutableRefObject } from "react";
import type { ObservatoryProps } from "../observatoryProps";
import { refreshAnnotations } from "../../globe/annotationInput";
import { pacificId } from "../pacific/pacificMoment";
import type { BrowseOrigin, CataloguePin, StoryNavigationValue } from "../journeys/storyNavigationTypes";
import type { StoryPlace } from "./places";

export function useStoryPreviewControls(explorer: ObservatoryProps["explorer"]) {
  const returningPin = useRef<CataloguePin | null>(null);
  const openingPin = useRef<CataloguePin | null>(null);
  const [open, setOpen] = useState(false);
  const origin = useRef<{
    camera: ReturnType<typeof explorer.read>;
    flat: boolean;
    journey: boolean;
    place?: StoryPlace | undefined;
  } | null>(null);
  function clear() {
    origin.current = null;
    setOpen(false);
  }
  function preview(
    place?: Pick<StoryPlace, "lon" | "lat"> & { zoom?: number },
    restore = true,
    keepProjection = false,
  ) {
    if (place) {
      origin.current ??= { camera: explorer.read(), flat: explorer.flat, journey: keepProjection };
      if (!keepProjection) {
        origin.current.place =
          "label" in place && typeof place.label === "string" ? { ...place, label: place.label } : undefined;
        setOpen(true);
      }
      refreshAnnotations(place);
    } else if (origin.current?.journey === keepProjection) {
      const saved = origin.current;
      origin.current = null;
      if (!keepProjection) setOpen(false);
      if (restore) explorer.restore(saved.camera, keepProjection ? explorer.flat : saved.flat);
    }
  }
  function restorePin(pin: CataloguePin) {
    origin.current = { camera: pin.sourceCamera, flat: pin.sourceFlat, journey: false, place: pin.place };
    setOpen(true);
    refreshAnnotations();
  }
  return { origin, open, preview, clear, restorePin, returningPin, openingPin };
}

export function pinnedStoryActions(
  controls: ReturnType<typeof useStoryPreviewControls>,
  explorer: ObservatoryProps["explorer"],
  browse: MutableRefObject<BrowseOrigin | null>,
  openStory: (id: string, trigger: string) => void,
): Pick<StoryNavigationValue, "openPinned" | "claimPin"> {
  const { origin, openingPin, returningPin, restorePin } = controls;
  return {
    openPinned(id, scope, trigger, listScroll) {
      const start = origin.current;
      const camera = explorer.read();
      const flat = explorer.flat;
      const pin = start?.place
        ? {
            story: id,
            place: start.place,
            scope,
            trigger,
            listScroll,
            sourceCamera: start.camera,
            sourceFlat: start.flat,
          }
        : null;
      openingPin.current = pin;
      openStory(id, trigger);
      openingPin.current = null;
      if (pin && browse.current && id !== pacificId) {
        browse.current = { ...browse.current, camera, flat, cataloguePin: pin };
      }
    },
    claimPin(scope) {
      const pin = returningPin.current;
      if (!pin || pin.scope !== scope) return null;
      returningPin.current = null;
      restorePin(pin);
      return pin;
    },
  };
}
