import type { StoryMoment } from "../observations/storyMoment";

export const pacificId = "pacific";
export const pacificTitle = "Through the Pacific";
export const alohaStation = { lon: -158, lat: 22.75, name: "Station ALOHA" };
export const stationCastTrigger = "place-open-cast";
export const castAt = Date.UTC(2024, 11, 19);
export const underwaterStart = 482;

export interface PacificPosition {
  position: number;
  profile: boolean;
  section?: boolean;
}

export function readPacificPosition(moment?: StoryMoment): PacificPosition {
  const value = moment?.choice;
  const position = value && /^\d{1,4}$/.test(value) ? Math.min(1000, Number(value)) : 0;
  const chapter = moment?.chapter;
  const under = position >= underwaterStart;
  return {
    position,
    profile: under && (chapter === "profile" || chapter === "section-profile"),
    section: under && (chapter === "section" || chapter === "section-profile"),
  };
}

export function pacificMoment({ position, profile, section }: PacificPosition, map: boolean): StoryMoment {
  return {
    id: pacificId,
    map,
    at: castAt,
    choice: String(position),
    chapter: section ? (profile ? "section-profile" : "section") : profile ? "profile" : "descent",
  };
}
