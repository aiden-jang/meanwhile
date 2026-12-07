import { earthPickerTrigger } from "../earthPickerOrigin";
import { afterDarkPickerTrigger } from "../tonight/afterDarkOrigin";
import { fijiPickerTrigger } from "../FijiStoryPicker";
import { returnToScene, sceneEntry } from "../continuity/sceneEntry";
import { smokeTrigger } from "../../sources/observations/smokeRecord";
import { passageRecord } from "../tonga/honolulu";
import type { ObservatoryProps } from "../observatoryProps";
import { searchStories } from "../storyIndex";
import { captureCollection } from "../visitor/collectionReturn";
import { isReadingCue } from "../discovery/readingCues";
import { backToExplore, isWorldStoryMarker } from "../discovery/worldStoryMarker";
import { weatherOrigin } from "../storm/weatherHandoff";
import { auroraHandoff } from "./auroraJourney";
import type { BrowseOrigin } from "./storyNavigationTypes";
import { catalogueRowOffset, type PanelReturn } from "../panelReturn";

export function captureBrowseOrigin(
  { explorer, views }: ObservatoryProps,
  trigger: string,
  active: string | null,
  previous: BrowseOrigin | null,
  preview: Pick<BrowseOrigin, "camera" | "flat"> | null,
): BrowseOrigin | null {
  const collection = captureCollection(trigger);
  const fromFiji = trigger === fijiPickerTrigger;
  const fromStory =
    fromFiji ||
    trigger === earthPickerTrigger ||
    trigger === afterDarkPickerTrigger ||
    trigger.startsWith("related-story-") ||
    ["open-observatory-find", "follow-nightfall"].includes(trigger);
  if (!collection && !fromStory && (active !== null || previous)) return previous;
  const scrollTarget = views.observing ? "observatory-intro" : "chrome-rail";
  const panel = document.getElementById(scrollTarget);
  const browsing = views.observing ? views.browser.open : views.browser.pane === "stories";
  return {
    entry: sceneEntry(),
    route: views.navigation.capture(explorer.read()),
    camera: preview?.camera ?? explorer.read(),
    scroll: panel?.scrollTop ?? 0,
    rowOffset: catalogueRowOffset(panel, trigger),
    scrollTarget,
    flat: preview?.flat ?? explorer.flat,
    ...(collection ? { collection } : {}),
    ...(previous ? { previous } : {}),
    label:
      (trigger === earthPickerTrigger ? "Back to live layers" : undefined) ??
      (views.landing && isReadingCue(trigger) ? "Back to home" : undefined) ??
      (trigger === afterDarkPickerTrigger ? "Back to Tonight’s Sky" : undefined) ??
      (fromFiji ? "Back to Beneath Fiji" : undefined) ??
      weatherOrigin(trigger) ??
      (isWorldStoryMarker(trigger) || trigger.startsWith("context-story-")
        ? backToExplore
        : trigger === auroraHandoff
          ? "Back to the ISS finding"
          : collection
            ? "Back to Saved"
            : fromStory && active
              ? `Back to ${searchStories.find((item) => item.id === active)?.title ?? "previous story"}`
              : browsing
                ? "Back to stories"
                : views.observing
                  ? "Back to home"
                  : "Back to layers"),
    trigger,
  };
}

export function openStoryCatalogue(
  { views, onExplore }: ObservatoryProps,
  restore: (position: PanelReturn) => void,
  focusSearch: boolean,
  entry?: string,
) {
  const focus = focusSearch ? "story-search-input" : (entry ?? "explorer-stories-tab");
  views.navigation.requestExploreFocus(focus);
  if (focusSearch) {
    views.browser.scroll.current = 0;
    views.browser.select(null);
  }
  views.browser.fold("journeys", false);
  views.browser.show("stories");
  onExplore(true);
  restore({
    scrollTarget: "chrome-rail",
    scroll: views.browser.scroll.current,
    focus,
    fallback: "explorer-stories-tab",
  });
}

export function storyReturnLabel(source: BrowseOrigin | null, active: string | null, trigger: string | null) {
  if (source?.trigger === "coast-rain-replay" || source?.trigger === "coast-weather-now")
    return "Back to San Francisco";
  if (source?.trigger === smokeTrigger) return "Back to New York";
  if (trigger === passageRecord) return "Back to Honolulu";
  if (source?.trigger === "open-layer-wind-story") return "Back to Surface wind";
  if (source?.trigger === "open-layer-lightning-story") return "Back to Lightning";
  if (source) return source.label;
  return active && !trigger?.startsWith("event-story-") && !trigger?.startsWith("archive-story-")
    ? "Back to stories"
    : undefined;
}

export function returnThroughWorld(
  { views, world }: ObservatoryProps,
  active: string | null,
  source: BrowseOrigin,
) {
  const trigger = source.trigger;
  views.visitCheckpoint.current();
  const entry = sceneEntry();
  if (
    active === "kilauea" &&
    trigger === "world-kilauea" &&
    entry &&
    world?.optics.releaseSurvey?.(() => {
      if (sceneEntry()?.id === entry.id) history.back();
    })
  ) {
    world.wake();
  } else if (!returnToScene(source.entry)) history.back();
  return true;
}

export function returnsThroughWorld(trigger: string, deckTrigger: string | null) {
  return (
    deckTrigger === passageRecord ||
    trigger === earthPickerTrigger ||
    trigger === fijiPickerTrigger ||
    trigger === afterDarkPickerTrigger ||
    trigger === "coast-rain-replay" ||
    trigger === "coast-weather-now" ||
    trigger === smokeTrigger ||
    isWorldStoryMarker(trigger) ||
    trigger.startsWith("context-story-") ||
    !!weatherOrigin(trigger) ||
    ["related-story-oahu-archive", "related-story-oahu-buoy", "related-story-mokapu-pin"].includes(trigger)
  );
}
