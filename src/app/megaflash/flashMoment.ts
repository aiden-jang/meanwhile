import type { StoryMoment } from "../observations/storyMoment";

export const flashStart = Date.parse("2017-10-22T08:56:45.834Z");
export const DURATION = 7391;
export const BIN = 250;

export function keptFlashStep(moment?: StoryMoment) {
  if (
    moment?.id !== "megaflash" ||
    moment.at === undefined ||
    !["inspect", "optical"].includes(moment.chapter ?? "")
  )
    return;
  const offset = moment.at - flashStart;
  if (offset >= 0 && offset < DURATION) return Math.floor(offset / BIN);
}
