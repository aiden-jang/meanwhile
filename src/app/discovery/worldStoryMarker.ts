import { honoluluTrigger, eruptionMarker } from "../tonga/honolulu";
import { floatExploreTrigger } from "../float/firstProfile";
import { isReadingCue } from "./readingCues";
import { hawaiiPlaces } from "./hawaiiPlaces";

export { isReadingCue };
export const backToExplore = "Back to Explore";

export function isWorldStoryMarker(trigger: string) {
  return (
    isReadingCue(trigger) ||
    trigger === eruptionMarker ||
    trigger === honoluluTrigger ||
    trigger === floatExploreTrigger ||
    hawaiiPlaces.some((place) => place.trigger === trigger)
  );
}
