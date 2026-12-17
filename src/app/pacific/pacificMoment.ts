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
  atlantic?: boolean;
}

export function readPacificPosition(moment?: StoryMoment): PacificPosition {
  const value = moment?.choice;

  const chapter = moment?.chapter;
  const atlantic = chapter === "atlantic" || chapter === "atlantic-profile";
  const format = atlantic ? /^\d{1,4}(?:\.\d{1,2})?$/ : /^\d{1,4}$/;
  const position = value && format.test(value) ? Math.min(1000, Number(value)) : 0;
  const under = position >= underwaterStart;
  return {
    position,
    ...(atlantic ? { atlantic: true } : {}),
    profile:
      under && (chapter === "atlantic-profile" || chapter === "profile" || chapter === "section-profile"),
    section: under && (chapter === "section" || chapter === "section-profile"),
  };
}

export function pacificMoment(
  { position, profile, section, atlantic }: PacificPosition,
  map: boolean,
): StoryMoment {
  return {
    id: pacificId,
    map,
    at: atlantic ? Date.UTC(2026, 9, 20, 7, 44) : castAt,
    choice: String(position),
    chapter: atlantic
      ? profile
        ? "atlantic-profile"
        : "atlantic"
      : section
        ? profile
          ? "section-profile"
          : "section"
        : profile
          ? "profile"
          : "descent",
  };
}
